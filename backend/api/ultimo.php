<?php

// =========================================================
// API: ultimo.php
// Retorna a última leitura de um sensor específico
// Método: GET
// Parâmetros: chave_sensor
// =========================================================

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    responderErro('Método não permitido.', 405);
}

$chave = trim($_GET['chave_sensor'] ?? '');

if (empty($chave)) {
    responderErro('Parâmetro chave_sensor é obrigatório.');
}

$pdo = getConnection();

// Busca o sensor
$stmtSensor = $pdo->prepare(
    'SELECT id, nome, ambiente, tipo_sensor FROM sensores
     WHERE chave_sensor = :chave AND ativo = 1 LIMIT 1'
);
$stmtSensor->execute([':chave' => $chave]);
$sensor = $stmtSensor->fetch();

if (!$sensor) {
    responderErro('Sensor não encontrado ou inativo.', 404);
}

// Busca a última leitura
$stmtLeitura = $pdo->prepare(
    'SELECT temperatura, umidade, ambiente, ip_origem, criado_em
     FROM leituras
     WHERE sensor_id = :sensor_id
     ORDER BY criado_em DESC
     LIMIT 1'
);
$stmtLeitura->execute([':sensor_id' => $sensor['id']]);
$leitura = $stmtLeitura->fetch();

// Busca as configurações do sensor para calcular o status
$stmtConfig = $pdo->prepare(
    'SELECT intervalo_envio FROM configuracoes_sensores WHERE sensor_id = :sensor_id LIMIT 1'
);
$stmtConfig->execute([':sensor_id' => $sensor['id']]);
$config = $stmtConfig->fetch();

// Calcula status online/offline
$status = 'sem_leitura';

if ($leitura && $config) {
    $intervalo       = (int) $config['intervalo_envio'];
    $tolerancia      = $intervalo * 2;
    $ultimaLeitura   = strtotime($leitura['criado_em']);
    $segundosPassados = time() - $ultimaLeitura;

    $status = ($segundosPassados <= $tolerancia) ? 'online' : 'offline';
}

responderSucesso([
    'sensor'  => [
        'nome'        => $sensor['nome'],
        'chave_sensor' => $chave,
        'ambiente'    => $sensor['ambiente'],
        'tipo_sensor' => $sensor['tipo_sensor'],
        'status'      => $status,
    ],
    'leitura' => $leitura ?: null,
]);
