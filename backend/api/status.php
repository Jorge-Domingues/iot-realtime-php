<?php

// =========================================================
// API: status.php
// Retorna o status online/offline de todos os sensores
// Método: GET
// =========================================================

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    responderErro('Método não permitido.', 405);
}

$pdo = getConnection();

// Busca todos os sensores ativos com sua última leitura e intervalo configurado
$stmt = $pdo->query(
    'SELECT
        s.id,
        s.nome,
        s.chave_sensor,
        s.ambiente,
        s.tipo_sensor,
        COALESCE(cs.intervalo_envio, 60) AS intervalo_envio,
        (
            SELECT MAX(l.criado_em)
            FROM leituras l
            WHERE l.sensor_id = s.id
        ) AS ultima_leitura,
        (
            SELECT l2.temperatura
            FROM leituras l2
            WHERE l2.sensor_id = s.id
            ORDER BY l2.criado_em DESC LIMIT 1
        ) AS ultima_temperatura,
        (
            SELECT l3.umidade
            FROM leituras l3
            WHERE l3.sensor_id = s.id
            ORDER BY l3.criado_em DESC LIMIT 1
        ) AS ultima_umidade
     FROM sensores s
     LEFT JOIN configuracoes_sensores cs ON cs.sensor_id = s.id
     WHERE s.ativo = 1
     ORDER BY s.nome ASC'
);

$sensores = $stmt->fetchAll();
$agora    = time();

$resultado = [];

foreach ($sensores as $sensor) {
    $status = 'sem_leitura';

    if ($sensor['ultima_leitura']) {
        $intervalo        = (int) $sensor['intervalo_envio'];
        $tolerancia       = $intervalo * 2;
        $segundosPassados  = $agora - strtotime($sensor['ultima_leitura']);
        $status            = ($segundosPassados <= $tolerancia) ? 'online' : 'offline';
    }

    $resultado[] = [
        'id'                 => $sensor['id'],
        'nome'               => $sensor['nome'],
        'chave_sensor'       => $sensor['chave_sensor'],
        'ambiente'           => $sensor['ambiente'],
        'tipo_sensor'        => $sensor['tipo_sensor'],
        'status'             => $status,
        'ultima_temperatura' => $sensor['ultima_temperatura'],
        'ultima_umidade'     => $sensor['ultima_umidade'],
        'ultima_leitura'     => $sensor['ultima_leitura'],
    ];
}

responderSucesso(['sensores' => $resultado]);
