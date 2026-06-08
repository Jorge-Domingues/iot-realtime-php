<?php

// =========================================================
// API: receber.php
// Recebe os dados de temperatura e umidade do Arduino
// Método: GET
// Parâmetros: chave_sensor, temperatura, umidade
// =========================================================

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../config/database.php';

// Aceita apenas GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    responderErro('Método não permitido.', 405);
}

// Lê e valida os parâmetros
$chave       = trim($_GET['chave_sensor'] ?? '');
$temperatura = $_GET['temperatura'] ?? null;
$umidade     = $_GET['umidade']     ?? null;

if (empty($chave)) {
    responderErro('Parâmetro chave_sensor é obrigatório.');
}

if ($temperatura === null || $umidade === null) {
    responderErro('Parâmetros temperatura e umidade são obrigatórios.');
}

if (!is_numeric($temperatura) || !is_numeric($umidade)) {
    responderErro('Temperatura e umidade devem ser valores numéricos.');
}

$temperatura = (float) $temperatura;
$umidade     = (float) $umidade;

// Verifica se o sensor existe e está ativo
$pdo = getConnection();

$stmt = $pdo->prepare(
    'SELECT s.id, s.nome, s.ambiente, s.tipo_sensor, COALESCE(cs.intervalo_envio, 60) AS intervalo_envio
     FROM sensores s
     LEFT JOIN configuracoes_sensores cs ON cs.sensor_id = s.id
     WHERE s.chave_sensor = :chave AND s.ativo = 1 LIMIT 1'
);
$stmt->execute([':chave' => $chave]);
$sensor = $stmt->fetch();

if (!$sensor) {
    responderErro('Chave de sensor inválida ou sensor inativo.', 401);
}

// Captura o IP de origem do Arduino
$ip = $_SERVER['REMOTE_ADDR'] ?? null;

// Salva a leitura no banco
$insert = $pdo->prepare(
    'INSERT INTO leituras (sensor_id, temperatura, umidade, ambiente, ip_origem)
     VALUES (:sensor_id, :temperatura, :umidade, :ambiente, :ip_origem)'
);

$insert->execute([
    ':sensor_id'  => $sensor['id'],
    ':temperatura' => $temperatura,
    ':umidade'    => $umidade,
    ':ambiente'   => $sensor['ambiente'],
    ':ip_origem'  => $ip,
]);

// Grava no arquivo de cache JSON
$cacheDir = __DIR__ . '/../cache';
if (!is_dir($cacheDir)) {
    mkdir($cacheDir, 0777, true);
}
$cacheFile = $cacheDir . '/sensor_' . $chave . '.json';
$cacheData = [
    'sensor' => [
        'nome'            => $sensor['nome'],
        'chave_sensor'    => $chave,
        'ambiente'        => $sensor['ambiente'],
        'tipo_sensor'     => $sensor['tipo_sensor'],
        'intervalo_envio' => (int) $sensor['intervalo_envio']
    ],
    'leitura' => [
        'temperatura' => $temperatura,
        'umidade'     => $umidade,
        'ambiente'    => $sensor['ambiente'],
        'ip_origem'   => $ip,
        'criado_em'   => date('Y-m-d H:i:s')
    ]
];
file_put_contents($cacheFile, json_encode($cacheData, JSON_UNESCAPED_UNICODE));

responderSucesso(null, 'Leitura registrada com sucesso.', 201);
