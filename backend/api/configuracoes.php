<?php

// =========================================================
// API: configuracoes.php
// Lê e salva as configurações de um sensor
// GET  ?sensor_id=1  → retorna as configurações
// POST              → salva as configurações (JSON body)
// =========================================================

session_start();

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../config/database.php';

// Verifica autenticação
if (empty($_SESSION['usuario_id'])) {
    responderErro('Não autenticado.', 401);
}

$pdo = getConnection();

// ---------------------------------------------------------
// GET: retorna as configurações do sensor
// ---------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    $sensorId = (int) ($_GET['sensor_id'] ?? 0);

    if ($sensorId < 1) {
        responderErro('sensor_id é obrigatório.');
    }

    // Verifica se o sensor pertence ao usuário logado
    $stmtSensor = $pdo->prepare(
        'SELECT id, nome, chave_sensor, ambiente, tipo_sensor, ativo FROM sensores
         WHERE id = :id AND usuario_id = :uid LIMIT 1'
    );
    $stmtSensor->execute([':id' => $sensorId, ':uid' => $_SESSION['usuario_id']]);
    $sensor = $stmtSensor->fetch();

    if (!$sensor) {
        responderErro('Sensor não encontrado.', 404);
    }

    $stmtConfig = $pdo->prepare(
        'SELECT * FROM configuracoes_sensores WHERE sensor_id = :id LIMIT 1'
    );
    $stmtConfig->execute([':id' => $sensorId]);
    $config = $stmtConfig->fetch();

    responderSucesso([
        'sensor'         => $sensor,
        'configuracoes'  => $config ?: null,
    ]);
}

// ---------------------------------------------------------
// POST: salva/atualiza as configurações do sensor
// ---------------------------------------------------------
elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $body = json_decode(file_get_contents('php://input'), true);

    $sensorId           = (int) ($body['sensor_id'] ?? 0);
    $intervaloEnvio     = (int) ($body['intervalo_envio'] ?? 60);
    $temperaturaMinima  = (float) ($body['temperatura_minima'] ?? 18.00);
    $temperaturaMaxima  = (float) ($body['temperatura_maxima'] ?? 32.00);
    $umidadeMinima      = (float) ($body['umidade_minima'] ?? 40.00);
    $umidadeMaxima      = (float) ($body['umidade_maxima'] ?? 80.00);
    $alertaTemperatura  = isset($body['alerta_temperatura']) ? (int) $body['alerta_temperatura'] : 1;
    $alertaUmidade      = isset($body['alerta_umidade'])     ? (int) $body['alerta_umidade']     : 1;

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

    // INSERT OR UPDATE (UPSERT)
    // Nota: PDO com EMULATE_PREPARES=false não aceita o mesmo placeholder
    // nomeado duas vezes. Usamos VALUES(col) para reutilizar os valores
    // do INSERT sem repetir os parâmetros.
    $stmt = $pdo->prepare(
        'INSERT INTO configuracoes_sensores
            (sensor_id, intervalo_envio, temperatura_minima, temperatura_maxima,
             umidade_minima, umidade_maxima, alerta_temperatura, alerta_umidade)
         VALUES
            (:sid, :intervalo, :tmin, :tmax, :umin, :umax, :at, :au)
         ON DUPLICATE KEY UPDATE
            intervalo_envio    = VALUES(intervalo_envio),
            temperatura_minima = VALUES(temperatura_minima),
            temperatura_maxima = VALUES(temperatura_maxima),
            umidade_minima     = VALUES(umidade_minima),
            umidade_maxima     = VALUES(umidade_maxima),
            alerta_temperatura = VALUES(alerta_temperatura),
            alerta_umidade     = VALUES(alerta_umidade)'
    );

    $stmt->execute([
        ':sid'       => $sensorId,
        ':intervalo' => $intervaloEnvio,
        ':tmin'      => $temperaturaMinima,
        ':tmax'      => $temperaturaMaxima,
        ':umin'      => $umidadeMinima,
        ':umax'      => $umidadeMaxima,
        ':at'        => $alertaTemperatura,
        ':au'        => $alertaUmidade,
    ]);

    responderSucesso(null, 'Configurações salvas com sucesso.');


} else {
    responderErro('Método não permitido.', 405);
}
