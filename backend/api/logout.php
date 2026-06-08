<?php

// =========================================================
// API: logout.php
// Encerra a sessão do usuário
// Método: POST
// =========================================================

session_start();

require_once __DIR__ . '/../helpers/response.php';

// Destrói a sessão
$_SESSION = [];
session_destroy();

responderSucesso(null, 'Logout realizado com sucesso.');
