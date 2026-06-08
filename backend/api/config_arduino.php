<?php

// =========================================================
// API: config_arduino.php
// Endpoint PÚBLICO — sem autenticação por sessão.
// O Arduino consulta este endpoint na inicialização para
// obter sua configuração: pino do sensor e intervalo de envio.
//
// Método: GET
// Parâmetro: chave_sensor
//
// Resposta de sucesso:
// {
//   "status": "sucesso",
//   "dados": {
//     "pino_dados": 2,
//     "tipo_sensor": "DHT11",
//     "intervalo_envio": 60,
//     "ambiente": "Sala"
//   }
// }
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

$stmt = $pdo->prepare(
    'SELECT
        s.pino_dados,
        s.tipo_sensor,
        s.ambiente,
        COALESCE(cs.intervalo_envio, 60) AS intervalo_envio
     FROM sensores s
     LEFT JOIN configuracoes_sensores cs ON cs.sensor_id = s.id
     WHERE s.chave_sensor = :chave AND s.ativo = 1
     LIMIT 1'
);
$stmt->execute([':chave' => $chave]);
$config = $stmt->fetch();

if (!$config) {
    responderErro('Chave de sensor inválida ou sensor inativo.', 404);
}

responderSucesso([
    'pino_dados'     => (int) $config['pino_dados'],
    'tipo_sensor'    => $config['tipo_sensor'],
    'intervalo_envio' => (int) $config['intervalo_envio'],
    'ambiente'       => $config['ambiente'],
]);
