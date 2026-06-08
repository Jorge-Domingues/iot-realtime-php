<?php

// =========================================================
// Helper: Funções de resposta padronizada em JSON
// =========================================================

header('Content-Type: application/json; charset=UTF-8');

/**
 * Envia uma resposta de sucesso e encerra a execução.
 *
 * @param mixed  $dados   Dados a serem retornados
 * @param string $mensagem Mensagem opcional
 * @param int    $codigo  Código HTTP
 */
function responderSucesso(mixed $dados = null, string $mensagem = 'OK', int $codigo = 200): void
{
    http_response_code($codigo);

    $resposta = [
        'status'  => 'sucesso',
        'mensagem' => $mensagem,
    ];

    if ($dados !== null) {
        $resposta['dados'] = $dados;
    }

    echo json_encode($resposta, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Envia uma resposta de erro e encerra a execução.
 *
 * @param string $mensagem Mensagem de erro
 * @param int    $codigo  Código HTTP
 */
function responderErro(string $mensagem, int $codigo = 400): void
{
    http_response_code($codigo);

    echo json_encode([
        'status'  => 'erro',
        'mensagem' => $mensagem,
    ], JSON_UNESCAPED_UNICODE);

    exit;
}
