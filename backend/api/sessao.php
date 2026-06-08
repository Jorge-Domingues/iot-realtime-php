<?php

// =========================================================
// API: sessao.php
// Verifica se o usuário está autenticado
// Método: GET
// =========================================================

session_start();

require_once __DIR__ . '/../helpers/response.php';

if (empty($_SESSION['usuario_id'])) {
    responderErro('Não autenticado.', 401);
}

responderSucesso([
    'usuario_id' => $_SESSION['usuario_id'],
    'login'      => $_SESSION['usuario_login'],
    'logado_em'  => $_SESSION['logado_em'],
]);
