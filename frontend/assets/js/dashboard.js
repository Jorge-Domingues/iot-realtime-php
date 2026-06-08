// =========================================================
// dashboard.js - Leituras em tempo real via SSE
// =========================================================

const ENDPOINT_SENSORES = '../backend/api/status.php';
const ENDPOINT_STREAM   = '../backend/api/stream.php';
const ENDPOINT_ULTIMO   = '../backend/api/ultimo.php'; // Fallback

// --- Elementos do DOM ------------------------------------
const elTemperatura   = document.getElementById('temperatura');
const elUmidade       = document.getElementById('umidade');
const elAmbiente      = document.getElementById('ambiente');
const elUltimaLeitura = document.getElementById('ultima-leitura');
const elStatus        = document.getElementById('status-sensor');
const elSelectSensor  = document.getElementById('select-sensor');
const elConexaoStatus = document.getElementById('conexao-status');
const elConexaoTexto  = document.getElementById('conexao-texto');

// --- Controle de Estado ---------------------------------
let chaveSensorSelecionado = '';
let eventSource            = null;
let tentativas             = 0;
let intervalFallback       = null;

// --- Utilitários ----------------------------------------

function formatarData(dataStr) {
    if (!dataStr) return '--';
    const data = new Date(dataStr.replace(' ', 'T'));
    return data.toLocaleString('pt-BR', {
        day:    '2-digit',
        month:  '2-digit',
        year:   'numeric',
        hour:   '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}

function renderizarStatus(status) {
    const labels = {
        online:      'Online',
        offline:     'Offline',
        sem_leitura: 'Sem leitura',
    };
    elStatus.className = `badge-status ${status}`;
    elStatus.innerHTML = `<span class="dot"></span> ${labels[status] ?? 'Desconhecido'}`;
}

function setConexao(estado) {
    // estados: 'conectando' | 'conectado' | 'reconectando' | 'fallback'
    const config = {
        conectando:   { cls: 'text-warning', icone: 'bi-wifi',          texto: 'Conectando...' },
        conectado:    { cls: 'text-success', icone: 'bi-wifi',          texto: 'Tempo real' },
        reconectando: { cls: 'text-warning', icone: 'bi-wifi-off',      texto: 'Reconectando...' },
        fallback:     { cls: 'text-muted',   icone: 'bi-arrow-repeat',  texto: 'Polling 30s' },
    };

    const c = config[estado] ?? config.fallback;
    if (elConexaoStatus) {
        elConexaoStatus.className = `small ${c.cls} d-flex align-items-center gap-1`;
        elConexaoStatus.innerHTML = `<i class="bi ${c.icone}"></i><span id="conexao-texto">${c.texto}</span>`;
    }
}

function atualizarDados(sensor, leitura) {
    renderizarStatus(sensor.status);

    if (leitura) {
        elTemperatura.textContent   = parseFloat(leitura.temperatura).toFixed(1);
        elUmidade.textContent       = parseFloat(leitura.umidade).toFixed(1);
        elAmbiente.textContent      = leitura.ambiente ?? sensor.ambiente;
        elUltimaLeitura.textContent = formatarData(leitura.criado_em);
    } else {
        elTemperatura.textContent   = '--';
        elUmidade.textContent       = '--';
        elAmbiente.textContent      = sensor.ambiente;
        elUltimaLeitura.textContent = 'Sem leituras registradas';
    }
}

// =========================================================
// SSE — Server-Sent Events
// =========================================================

function conectarSSE() {
    // Fecha conexão anterior se houver
    if (eventSource) {
        eventSource.close();
        eventSource = null;
    }

    if (!chaveSensorSelecionado) return;

    setConexao('conectando');

    const url = `${ENDPOINT_STREAM}?chave_sensor=${encodeURIComponent(chaveSensorSelecionado)}`;
    eventSource = new EventSource(url, { withCredentials: true });

    // --- Evento: conectado ao stream --------------------
    eventSource.addEventListener('conectado', () => {
        tentativas = 0;
        setConexao('conectado');
        console.info('[SSE] Conexão estabelecida para:', chaveSensorSelecionado);
    });

    // --- Evento: nova leitura do banco ------------------
    eventSource.addEventListener('leitura', (e) => {
        try {
            const payload = JSON.parse(e.data);
            atualizarDados(payload.sensor, payload.leitura);
        } catch (err) {
            console.warn('[SSE] Erro ao parsear evento leitura:', err);
        }
    });

    // --- Evento: erro de autenticação ou sensor ---------
    eventSource.addEventListener('erro', (e) => {
        try {
            const payload = JSON.parse(e.data);
            console.error('[SSE] Erro do servidor:', payload.mensagem);
        } catch (_) {}
        eventSource.close();
        ativarFallback();
    });

    // --- Erro de conexão (rede, servidor fora etc.) -----
    eventSource.onerror = () => {
        tentativas++;
        console.warn(`[SSE] Conexão perdida (tentativa ${tentativas}).`);
        setConexao('reconectando');

        // Após 5 falhas consecutivas, usa polling como fallback
        if (tentativas >= 5) {
            console.warn('[SSE] Muitas falhas — ativando fallback de polling.');
            eventSource.close();
            ativarFallback();
        }
    };
}

// =========================================================
// Fallback: polling se SSE não funcionar
// =========================================================

function ativarFallback() {
    if (intervalFallback) return; // Já ativo

    setConexao('fallback');
    console.info('[Fallback] Polling a cada 30s ativado para:', chaveSensorSelecionado);

    carregarUltimaLeituraFallback();
    intervalFallback = setInterval(carregarUltimaLeituraFallback, 10000);
}

async function carregarUltimaLeituraFallback() {
    if (!chaveSensorSelecionado) return;

    try {
        const url      = `${ENDPOINT_ULTIMO}?chave_sensor=${encodeURIComponent(chaveSensorSelecionado)}`;
        const resposta = await fetch(url, { credentials: 'include' });
        const json     = await resposta.json();

        if (json.status !== 'sucesso') return;

        atualizarDados(json.dados.sensor, json.dados.leitura);

    } catch (err) {
        console.warn('[Fallback] Erro ao buscar leitura:', err);
    }
}

// =========================================================
// Inicialização e Carregamento de Sensores
// =========================================================

async function inicializarDashboard() {
    try {
        const resposta = await fetch(ENDPOINT_SENSORES, { credentials: 'include' });
        const json     = await resposta.json();

        if (json.status !== 'sucesso') {
            console.error('Erro ao buscar sensores:', json.mensagem);
            return;
        }

        const sensores = json.dados.sensores;

        if (sensores.length === 0) {
            elSelectSensor.innerHTML = '<option value="">Nenhum sensor</option>';
            elTemperatura.textContent   = '--';
            elUmidade.textContent       = '--';
            elAmbiente.textContent      = '--';
            elUltimaLeitura.textContent = '--';
            renderizarStatus('sem_leitura');
            if (elConexaoStatus) {
                elConexaoStatus.innerHTML = '<span class="text-danger small"><i class="bi bi-exclamation-triangle"></i> Cadastre um sensor nas configurações</span>';
            }
            return;
        }

        elSelectSensor.innerHTML = '';
        sensores.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.chave_sensor;
            opt.textContent = `${s.nome} (${s.ambiente})`;
            elSelectSensor.appendChild(opt);
        });

        // Seleciona o primeiro sensor por padrão
        chaveSensorSelecionado = sensores[0].chave_sensor;
        elSelectSensor.value = chaveSensorSelecionado;

        // Inicia telemetria
        carregarUltimaLeituraFallback();
        conectarSSE();

    } catch (err) {
        console.error('Erro ao inicializar dashboard:', err);
    }
}

// Evento de troca de sensor no dropdown
elSelectSensor?.addEventListener('change', () => {
    const chave = elSelectSensor.value;
    if (chave) {
        chaveSensorSelecionado = chave;

        // Reset da tela para transição visual limpa
        elTemperatura.textContent   = '--';
        elUmidade.textContent       = '--';
        elAmbiente.textContent      = '--';
        elUltimaLeitura.textContent = 'Carregando...';
        renderizarStatus('sem_leitura');

        // Limpa polling se ativo
        if (intervalFallback) {
            clearInterval(intervalFallback);
            intervalFallback = null;
        }
        tentativas = 0;

        // Carrega leitura imediatamente e reabre o stream SSE
        carregarUltimaLeituraFallback();
        conectarSSE();
    }
});

// Inicialização de fato ao carregar a página
inicializarDashboard();

// Reconecta o SSE quando a aba volta a ficar visível
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !intervalFallback && chaveSensorSelecionado) {
        console.info('[SSE] Aba ativa — reconectando...');
        conectarSSE();
    }
});
