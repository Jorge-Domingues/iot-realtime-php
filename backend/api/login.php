<?php

// =========================================================
// API: login.php
// Autentica o usuário e inicia a sessão PHP
// Método: POST
// Body JSON: { "login": "...", "senha": "..." }
// =========================================================

session_start();

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responderErro('Método não permitido.', 405);
}

// Lê o corpo da requisição JSON
$body = json_decode(file_get_contents('php://input'), true);

$login = trim($body['login'] ?? '');
$senha = trim($body['senha'] ?? '');

if (empty($login) || empty($senha)) {
    responderErro('Login e senha são obrigatórios.');
}

$pdo = getConnection();

$stmt = $pdo->prepare(
    'SELECT id, login, senha, ativo FROM usuarios WHERE login = :login LIMIT 1'
);
$stmt->execute([':login' => $login]);
$usuario = $stmt->fetch();

if (!$usuario || !$usuario['ativo']) {
    responderErro('Usuário ou senha inválidos.', 401);
}

// Verifica senha com password_hash ou texto puro (para dados de exemplo)
$senhaValida = password_verify($senha, $usuario['senha'])
    || $senha === $usuario['senha'];   // compatibilidade com seed de exemplo

if (!$senhaValida) {
    responderErro('Usuário ou senha inválidos.', 401);
}

// Inicia a sessão
$_SESSION['usuario_id']    = $usuario['id'];
$_SESSION['usuario_login'] = $usuario['login'];
$_SESSION['logado_em']     = date('Y-m-d H:i:s');

responderSucesso([
    'login' => $usuario['login'],
], 'Login realizado com sucesso.');
