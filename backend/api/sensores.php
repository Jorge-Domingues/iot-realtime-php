<?php

// =========================================================
// API: sensores.php
// POST → cadastra um novo sensor vinculado ao usuário logado
//        e cria automaticamente uma entrada em configuracoes_sensores
// =========================================================

session_start();

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../config/database.php';

// Autenticação
if (empty($_SESSION['usuario_id'])) {
    responderErro('Não autenticado.', 401);
}

$pdo = getConnection();

// DELETE: Exclui um sensor
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $sensorId = (int) ($_GET['sensor_id'] ?? 0);

    if ($sensorId < 1) {
        responderErro('sensor_id é obrigatório.');
    }

    // Verifica posse do sensor
    $stmtVerifica = $pdo->prepare(
        'SELECT id FROM sensores WHERE id = :id AND usuario_id = :uid LIMIT 1'
    );
    $stmtVerifica->execute([':id' => $sensorId, ':uid' => $_SESSION['usuario_id']]);
    if (!$stmtVerifica->fetch()) {
        responderErro('Sensor não encontrado.', 404);
    }

    // Exclui o sensor (ON DELETE CASCADE cuidará das configurações e leituras)
    $stmtDelete = $pdo->prepare('DELETE FROM sensores WHERE id = :id');
    $stmtDelete->execute([':id' => $sensorId]);

    responderSucesso(null, 'Sensor excluído com sucesso.');
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responderErro('Método não permitido.', 405);
}

$body = json_decode(file_get_contents('php://input'), true);

$nome        = trim($body['nome']        ?? '');
$chaveSensor = trim($body['chave_sensor'] ?? '');
$ambiente    = trim($body['ambiente']    ?? '');
$descricao   = trim($body['descricao']   ?? '');
$tipoSensor  = trim($body['tipo_sensor'] ?? 'DHT11');
$pinoDados   = isset($body['pino_dados']) ? (int) $body['pino_dados'] : 2;

// Validações
if (empty($nome)) {
    responderErro('O nome do sensor é obrigatório.');
}
if (empty($chaveSensor)) {
    responderErro('A chave do sensor é obrigatória.');
}
if (empty($ambiente)) {
    responderErro('O ambiente é obrigatório.');
}
if ($pinoDados < 2 || $pinoDados > 13) {
    responderErro('O pino de dados deve ser um pino digital válido (2 a 13).');
}

// Sanitiza a chave: apenas letras, números e _
if (!preg_match('/^[A-Za-z0-9_]+$/', $chaveSensor)) {
    responderErro('A chave do sensor deve conter apenas letras, números e underscore (_).');
}

// Verifica se a chave já existe
$stmtVerifica = $pdo->prepare(
    'SELECT id FROM sensores WHERE chave_sensor = :chave LIMIT 1'
);
$stmtVerifica->execute([':chave' => $chaveSensor]);

if ($stmtVerifica->fetch()) {
    responderErro('Essa chave de sensor já está em uso. Escolha outra.');
}

// Inicia transação para garantir consistência
$pdo->beginTransaction();

try {
    // Insere o sensor
    $stmtSensor = $pdo->prepare(
        'INSERT INTO sensores (usuario_id, nome, chave_sensor, ambiente, descricao, tipo_sensor, pino_dados, ativo)
         VALUES (:uid, :nome, :chave, :ambiente, :descricao, :tipo, :pino, 1)'
    );
    $stmtSensor->execute([
        ':uid'       => $_SESSION['usuario_id'],
        ':nome'      => $nome,
        ':chave'     => $chaveSensor,
        ':ambiente'  => $ambiente,
        ':descricao' => $descricao ?: null,
        ':tipo'      => $tipoSensor,
        ':pino'      => $pinoDados,
    ]);

    $novoId = (int) $pdo->lastInsertId();

    // Cria configuração padrão para o sensor
    $stmtConfig = $pdo->prepare(
        'INSERT INTO configuracoes_sensores
            (sensor_id, intervalo_envio, temperatura_minima, temperatura_maxima,
             umidade_minima, umidade_maxima, alerta_temperatura, alerta_umidade)
         VALUES (:sid, 60, 18.00, 32.00, 40.00, 80.00, 1, 1)'
    );
    $stmtConfig->execute([':sid' => $novoId]);

    $pdo->commit();

    responderSucesso([
        'sensor_id'    => $novoId,
        'nome'         => $nome,
        'chave_sensor' => $chaveSensor,
        'ambiente'     => $ambiente,
    ], 'Sensor cadastrado com sucesso.', 201);

} catch (\Exception $e) {
    $pdo->rollBack();
    responderErro('Erro ao cadastrar o sensor. Tente novamente.', 500);
}
