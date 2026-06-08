<?php

// =========================================================
// API: stream.php
// Server-Sent Events (SSE) — push em tempo real
//
// O browser abre uma conexão persistente com este endpoint.
// O PHP verifica o banco a cada 2 segundos e envia um evento
// SSE sempre que houver uma leitura nova ou o status mudar.
//
// O browser reconecta automaticamente se a conexão cair.
//
// Método: GET
// Parâmetro: chave_sensor
// =========================================================

// --- Lê e fecha a sessão imediatamente ------------------
// Isso libera o lock de sessão do PHP, permitindo que outras
// requisições (ex: receber.php) executem em paralelo.
session_start();
$usuarioId = $_SESSION['usuario_id'] ?? null;
session_write_close();

// --- Desativa output buffering --------------------------
if (ob_get_level() > 0) {
    ob_end_clean();
}
ini_set('output_buffering', 'off');
ini_set('zlib.output_compression', false);

// --- Headers SSE ----------------------------------------
header('Content-Type: text/event-stream; charset=UTF-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('X-Accel-Buffering: no');   // Nginx (se houver proxy)
header('Connection: keep-alive');
header('Access-Control-Allow-Origin: *');

// Garante que o PHP não encerre por timeout
set_time_limit(0);
ignore_user_abort(false);

// --- Função auxiliar: envia um evento SSE ---------------
function enviarEvento(string $tipo, array $dados): void
{
    echo "event: {$tipo}\n";
    echo 'data: ' . json_encode($dados, JSON_UNESCAPED_UNICODE) . "\n\n";

    if (ob_get_level() > 0) ob_flush();
    flush();
}

// --- Autenticação ---------------------------------------
if (!$usuarioId) {
    enviarEvento('erro', ['mensagem' => 'Não autenticado.']);
    exit;
}

$chave = trim($_GET['chave_sensor'] ?? '');

if (empty($chave)) {
    enviarEvento('erro', ['mensagem' => 'Parâmetro chave_sensor é obrigatório.']);
    exit;
}

// --- Conexão com o banco --------------------------------
require_once __DIR__ . '/../config/database.php';

$pdo = getConnection();

// Valida o sensor
$stmtSensor = $pdo->prepare(
    'SELECT s.id, s.nome, s.ambiente, s.tipo_sensor,
            COALESCE(cs.intervalo_envio, 60) AS intervalo_envio
     FROM sensores s
     LEFT JOIN configuracoes_sensores cs ON cs.sensor_id = s.id
     WHERE s.chave_sensor = :chave AND s.ativo = 1 LIMIT 1'
);
$stmtSensor->execute([':chave' => $chave]);
$sensor = $stmtSensor->fetch(PDO::FETCH_ASSOC);

if (!$sensor) {
    enviarEvento('erro', ['mensagem' => 'Sensor não encontrado.']);
    exit;
}

// --- Caminho do arquivo de cache JSON -----------------------
$cacheFile = __DIR__ . '/../cache/sensor_' . $chave . '.json';

// --- Estado anterior (para detectar mudanças) -----------
$ultimoCriadoEm = null;
$iteracao       = 0;
$maxIteracoes   = 3600; // ~30 minutos (3600 × 0.5s). Browser reconecta depois.

// Envia evento inicial para o browser saber que conectou
enviarEvento('conectado', [
    'sensor'  => $sensor['nome'],
    'chave'   => $chave,
    'mensagem' => 'Conexão SSE estabelecida.',
]);

// --- Loop principal -------------------------------------
while (!connection_aborted() && $iteracao < $maxIteracoes) {
    $iteracao++;

    $leituraCached = null;
    if (file_exists($cacheFile)) {
        $content = file_get_contents($cacheFile);
        $leituraCached = json_decode($content, true);
    }

    if ($leituraCached && isset($leituraCached['leitura'])) {
        $leitura = $leituraCached['leitura'];
        $sensorCached = $leituraCached['sensor'];

        // Só envia evento se houver leitura nova
        if ($leitura['criado_em'] !== $ultimoCriadoEm) {
            $ultimoCriadoEm = $leitura['criado_em'];

            // Calcula status online/offline
            $intervalo        = (int) $sensorCached['intervalo_envio'];
            $segundosPassados  = time() - strtotime($leitura['criado_em']);
            $status            = ($segundosPassados <= $intervalo * 2) ? 'online' : 'offline';

            enviarEvento('leitura', [
                'sensor' => [
                    'nome'        => $sensorCached['nome'],
                    'chave_sensor' => $chave,
                    'ambiente'    => $sensorCached['ambiente'],
                    'tipo_sensor' => $sensorCached['tipo_sensor'],
                    'status'      => $status,
                ],
                'leitura' => [
                    'temperatura' => (float) $leitura['temperatura'],
                    'umidade'     => (float) $leitura['umidade'],
                    'ambiente'    => $leitura['ambiente'],
                    'ip_origem'   => $leitura['ip_origem'],
                    'criado_em'   => $leitura['criado_em'],
                ],
            ]);
        }
    }

    // Heartbeat a cada 60 iterações (30s) para manter a conexão viva
    if ($iteracao % 60 === 0) {
        echo ": heartbeat\n\n";
        if (ob_get_level() > 0) ob_flush();
        flush();
    }

    usleep(500000); // Verifica o arquivo JSON a cada 500ms (0.5s)
}

// Sinaliza ao browser para reconectar em 2 segundos
echo "retry: 2000\n";
echo ": stream encerrado — reconectando\n\n";
if (ob_get_level() > 0) ob_flush();
flush();
