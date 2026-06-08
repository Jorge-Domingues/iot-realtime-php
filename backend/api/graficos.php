<?php

// =========================================================
// API: graficos.php
// Retorna temperatura e umidade médias por hora de um dia
// Método: GET
// Parâmetros: sensor_id, data (YYYY-MM-DD, padrão: hoje)
// Requer: sessão ativa
// =========================================================

session_start();

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['usuario_id'])) {
    responderErro('Não autenticado.', 401);
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    responderErro('Método não permitido.', 405);
}

$sensorId = (int) ($_GET['sensor_id'] ?? 0);
$data     = trim($_GET['data'] ?? date('Y-m-d'));

if ($sensorId < 1) {
    responderErro('sensor_id é obrigatório.');
}

// Valida formato da data
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $data)) {
    responderErro('Formato de data inválido. Use YYYY-MM-DD.');
}

$pdo = getConnection();

// Verifica se o sensor pertence ao usuário logado
$stmtSensor = $pdo->prepare(
    'SELECT id, nome, ambiente, tipo_sensor FROM sensores
     WHERE id = :id AND usuario_id = :uid AND ativo = 1 LIMIT 1'
);
$stmtSensor->execute([':id' => $sensorId, ':uid' => $_SESSION['usuario_id']]);
$sensor = $stmtSensor->fetch();

if (!$sensor) {
    responderErro('Sensor não encontrado.', 404);
}

// Busca médias por hora do dia selecionado
$stmtDados = $pdo->prepare(
    'SELECT
        HOUR(criado_em)              AS hora,
        ROUND(AVG(temperatura), 1)  AS temperatura,
        ROUND(AVG(umidade), 1)      AS umidade,
        COUNT(*)                    AS total_leituras,
        MIN(temperatura)            AS temp_min,
        MAX(temperatura)            AS temp_max,
        MIN(umidade)                AS umid_min,
        MAX(umidade)                AS umid_max
     FROM leituras
     WHERE sensor_id = :sid
       AND DATE(criado_em) = :data
     GROUP BY HOUR(criado_em)
     ORDER BY hora ASC'
);
$stmtDados->execute([':sid' => $sensorId, ':data' => $data]);
$pontos = $stmtDados->fetchAll();

// Monta os arrays para os gráficos
$labels      = [];
$temperatura = [];
$umidade     = [];
$tempMin     = [];
$tempMax     = [];
$umidMin     = [];
$umidMax     = [];

foreach ($pontos as $p) {
    $labels[]      = sprintf('%02d:00', $p['hora']);
    $temperatura[] = (float) $p['temperatura'];
    $umidade[]     = (float) $p['umidade'];
    $tempMin[]     = (float) $p['temp_min'];
    $tempMax[]     = (float) $p['temp_max'];
    $umidMin[]     = (float) $p['umid_min'];
    $umidMax[]     = (float) $p['umid_max'];
}

responderSucesso([
    'sensor'      => $sensor,
    'data'        => $data,
    'total_pontos' => count($pontos),
    'labels'      => $labels,
    'temperatura' => $temperatura,
    'umidade'     => $umidade,
    'temp_min'    => $tempMin,
    'temp_max'    => $tempMax,
    'umid_min'    => $umidMin,
    'umid_max'    => $umidMax,
]);
