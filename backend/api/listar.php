<?php

// =========================================================
// API: listar.php
// Retorna o histórico de leituras com paginação
// Método: GET
// Parâmetros opcionais: limite (padrão 50), pagina (padrão 1)
// =========================================================

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    responderErro('Método não permitido.', 405);
}

$limite = (int) ($_GET['limite'] ?? 50);
$pagina = (int) ($_GET['pagina'] ?? 1);

// Segurança: limita o máximo de registros por página
if ($limite < 1 || $limite > 200) {
    $limite = 50;
}
if ($pagina < 1) {
    $pagina = 1;
}

$offset = ($pagina - 1) * $limite;

$pdo = getConnection();

// Conta o total de leituras
$total = (int) $pdo->query('SELECT COUNT(*) FROM leituras')->fetchColumn();

// Busca as leituras com dados do sensor
$stmt = $pdo->prepare(
    'SELECT
        l.id,
        l.temperatura,
        l.umidade,
        l.ambiente,
        l.ip_origem,
        l.criado_em,
        s.nome AS sensor_nome,
        s.chave_sensor
     FROM leituras l
     INNER JOIN sensores s ON s.id = l.sensor_id
     ORDER BY l.criado_em DESC
     LIMIT :limite OFFSET :offset'
);

$stmt->bindValue(':limite', $limite, PDO::PARAM_INT);
$stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
$stmt->execute();

$leituras = $stmt->fetchAll();

responderSucesso([
    'leituras'      => $leituras,
    'total'         => $total,
    'pagina_atual'  => $pagina,
    'limite'        => $limite,
    'total_paginas' => (int) ceil($total / $limite),
]);
