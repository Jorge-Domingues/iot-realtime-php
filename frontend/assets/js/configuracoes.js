// =========================================================
// configuracoes.js - Lógica da tela de configurações
// =========================================================

const ENDPOINT_SENSORES      = '../backend/api/status.php';
const ENDPOINT_CONFIGURACOES = '../backend/api/configuracoes.php';
const ENDPOINT_NOVO_SENSOR   = '../backend/api/sensores.php';

// --- Elementos do DOM ------------------------------------
const elSelectSensor  = document.getElementById('select-sensor');
const elForm          = document.getElementById('form-configuracoes');
const elAlerta        = document.getElementById('alerta-config');
const elBtnSalvar     = document.getElementById('btn-salvar');
const elBtnExcluir    = document.getElementById('btn-excluir');
const elCardForm      = document.getElementById('card-form');

// --- Utilitários -----------------------------------------

function mostrarAlerta(mensagem, tipo = 'success') {
    elAlerta.className = `alert alert-${tipo} d-flex align-items-center gap-2`;
    elAlerta.innerHTML = `<i class="bi bi-${tipo === 'success' ? 'check-circle' : 'exclamation-triangle'}"></i> ${mensagem}`;
    elAlerta.classList.remove('d-none');

    setTimeout(() => elAlerta.classList.add('d-none'), 4000);
}

function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str ?? '';
    return d.innerHTML;
}

// --- Carrega lista de sensores no <select> ---------------

async function carregarSensores(selecionarId = null) {
    try {
        const resposta = await fetch(ENDPOINT_SENSORES, { credentials: 'include' });
        const json     = await resposta.json();

        if (json.status !== 'sucesso') return;

        const sensores = json.dados.sensores;

        elSelectSensor.innerHTML = '<option value="">Selecione um sensor...</option>';

        sensores.forEach(s => {
            const opt = document.createElement('option');
            opt.value       = s.id;
            opt.textContent = `${s.nome} — ${s.ambiente}`;
            elSelectSensor.appendChild(opt);
        });

        // Badge com contagem de sensores
        const badge = document.getElementById('badge-total-sensores');
        if (badge) {
            badge.textContent = `${sensores.length} sensor${sensores.length !== 1 ? 'es' : ''}`;
            badge.style.display = sensores.length ? '' : 'none';
        }

        // Seleciona automaticamente após cadastro
        if (selecionarId) {
            elSelectSensor.value = selecionarId;
            carregarConfiguracoes(selecionarId);
        }

    } catch (erro) {
        console.error('Erro ao carregar sensores:', erro);
    }
}

// --- Carrega as configurações do sensor selecionado ------

async function carregarConfiguracoes(sensorId) {
    elCardForm.classList.add('d-none');
    if (elBtnExcluir) elBtnExcluir.style.display = 'none';

    if (!sensorId) return;

    try {
        const url      = `${ENDPOINT_CONFIGURACOES}?sensor_id=${sensorId}`;
        const resposta = await fetch(url, { credentials: 'include' });
        const json     = await resposta.json();

        if (json.status !== 'sucesso') {
            mostrarAlerta(json.mensagem, 'danger');
            return;
        }

        const { sensor, configuracoes: cfg } = json.dados;

        // Popula campos do formulário
        document.getElementById('campo-sensor-nome').textContent =
            `${sensor.nome} — ${sensor.ambiente} (${sensor.tipo_sensor})`;

        document.getElementById('config-chave-sensor').value  = sensor.chave_sensor ?? '';
        document.getElementById('intervalo_envio').value      = cfg?.intervalo_envio     ?? 60;
        document.getElementById('temperatura_minima').value   = cfg?.temperatura_minima  ?? 18;
        document.getElementById('temperatura_maxima').value   = cfg?.temperatura_maxima  ?? 32;
        document.getElementById('umidade_minima').value       = cfg?.umidade_minima      ?? 40;
        document.getElementById('umidade_maxima').value       = cfg?.umidade_maxima      ?? 80;
        document.getElementById('alerta_temperatura').checked = (cfg?.alerta_temperatura ?? 1) == 1;
        document.getElementById('alerta_umidade').checked     = (cfg?.alerta_umidade     ?? 1) == 1;

        elCardForm.classList.remove('d-none');
        if (elBtnExcluir) elBtnExcluir.style.display = 'block';

    } catch (erro) {
        console.error('Erro ao carregar configurações:', erro);
    }
}

// Copiar chave do sensor nas configurações
document.getElementById('btn-copiar-config-chave')?.addEventListener('click', () => {
    const inputChave = document.getElementById('config-chave-sensor');
    const btn = document.getElementById('btn-copiar-config-chave');
    if (inputChave && inputChave.value) {
        navigator.clipboard.writeText(inputChave.value).then(() => {
            btn.innerHTML = '<i class="bi bi-check-lg text-success"></i>';
            setTimeout(() => { btn.innerHTML = '<i class="bi bi-clipboard"></i>'; }, 2000);
        });
    }
});

// --- Exclui o sensor selecionado -------------------------
elBtnExcluir?.addEventListener('click', async () => {
    const sensorId = elSelectSensor.value;
    if (!sensorId) return;

    const confirmado = confirm(
        'ATENÇÃO: Tem certeza que deseja excluir este sensor?\n\n' +
        'Todas as configurações e leituras históricas dele serão deletadas permanentemente do banco de dados!'
    );

    if (!confirmado) return;

    elBtnExcluir.disabled  = true;
    elBtnExcluir.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Excluindo...';

    try {
        const resposta = await fetch(`${ENDPOINT_NOVO_SENSOR}?sensor_id=${sensorId}`, {
            method:      'DELETE',
            credentials: 'include',
        });

        const json = await resposta.json();

        if (json.status === 'sucesso') {
            mostrarAlerta('Sensor excluído com sucesso!', 'success');
            
            // Oculta o formulário e o botão de exclusão
            elCardForm.classList.add('d-none');
            elBtnExcluir.style.display = 'none';

            // Recarrega a lista de sensores no select
            await carregarSensores();
        } else {
            mostrarAlerta(json.mensagem, 'danger');
        }

    } catch (erro) {
        mostrarAlerta('Erro de conexão ao tentar excluir o sensor.', 'danger');
    } finally {
        elBtnExcluir.disabled  = false;
        elBtnExcluir.innerHTML = '<i class="bi bi-trash me-2"></i>Excluir Sensor';
    }
});

// --- Salva as configurações ------------------------------

elForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    elBtnSalvar.disabled    = true;
    elBtnSalvar.textContent = 'Salvando...';

    const payload = {
        sensor_id:          parseInt(elSelectSensor.value),
        intervalo_envio:    parseInt(document.getElementById('intervalo_envio').value),
        temperatura_minima: parseFloat(document.getElementById('temperatura_minima').value),
        temperatura_maxima: parseFloat(document.getElementById('temperatura_maxima').value),
        umidade_minima:     parseFloat(document.getElementById('umidade_minima').value),
        umidade_maxima:     parseFloat(document.getElementById('umidade_maxima').value),
        alerta_temperatura: document.getElementById('alerta_temperatura').checked ? 1 : 0,
        alerta_umidade:     document.getElementById('alerta_umidade').checked     ? 1 : 0,
    };

    try {
        const resposta = await fetch(ENDPOINT_CONFIGURACOES, {
            method:      'POST',
            credentials: 'include',
            headers:     { 'Content-Type': 'application/json' },
            body:        JSON.stringify(payload),
        });

        const json = await resposta.json();

        if (json.status === 'sucesso') {
            mostrarAlerta('Configurações salvas com sucesso!', 'success');
        } else {
            mostrarAlerta(json.mensagem, 'danger');
        }

    } catch (erro) {
        mostrarAlerta('Erro ao salvar. Tente novamente.', 'danger');
    } finally {
        elBtnSalvar.disabled    = false;
        elBtnSalvar.textContent = 'Salvar Configurações';
    }
});

// --- Evento de troca de sensor ---------------------------
elSelectSensor.addEventListener('change', () => {
    carregarConfiguracoes(elSelectSensor.value);
});

// =========================================================
// --- Modal: Cadastro de Novo Sensor ----------------------
// =========================================================

const elBtnSalvarSensor = document.getElementById('btn-salvar-sensor');
const elAlertaModal     = document.getElementById('alerta-modal-sensor');
const elCampoNome       = document.getElementById('sensor-nome');
const elCampoChave      = document.getElementById('sensor-chave');
const elCampoPino       = document.getElementById('sensor-pino');
const elBadgePino       = document.getElementById('badge-pino-preview');

/**
 * Gera a chave automaticamente a partir do nome do sensor.
 * Ex: "Sensor Sala Principal" → "SENSOR_SALA_PRINCIPAL"
 */
function gerarChave(nome) {
    return nome
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')   // remove acentos
        .replace(/[^A-Z0-9]+/g, '_')       // troca espaços/especiais por _
        .replace(/^_+|_+$/g, '');          // remove _ do início/fim
}

// Auto-preenche a chave conforme o nome é digitado
elCampoNome?.addEventListener('input', () => {
    elCampoChave.value = gerarChave(elCampoNome.value);
});

// Limpa o modal quando é aberto
document.getElementById('modalNovoSensor')?.addEventListener('show.bs.modal', () => {
    document.getElementById('form-novo-sensor').reset();
    elAlertaModal.classList.add('d-none');
    elCampoChave.value = '';
    if (elCampoPino) elCampoPino.value = '2';
    if (elBadgePino) elBadgePino.textContent = '#define DHTPIN 2';
    elBtnSalvarSensor.disabled  = false;
    elBtnSalvarSensor.innerHTML = '<i class="bi bi-floppy me-2"></i>Cadastrar';
});

// Atualiza o badge do pino ao vivo
elCampoPino?.addEventListener('change', () => {
    if (elBadgePino) elBadgePino.textContent = `#define DHTPIN ${elCampoPino.value}`;
});

function mostrarAlertaModal(mensagem, tipo = 'danger') {
    elAlertaModal.className = `alert alert-${tipo} d-flex align-items-center gap-2 mb-3`;
    elAlertaModal.innerHTML = `<i class="bi bi-${tipo === 'success' ? 'check-circle' : 'exclamation-triangle'}"></i> ${mensagem}`;
    elAlertaModal.classList.remove('d-none');
}

// Salva o novo sensor
elBtnSalvarSensor?.addEventListener('click', async () => {
    const nome      = document.getElementById('sensor-nome').value.trim();
    const chave     = elCampoChave.value.trim();
    const ambiente  = document.getElementById('sensor-ambiente').value.trim();
    const tipo      = document.getElementById('sensor-tipo').value;
    const pino      = parseInt(document.getElementById('sensor-pino').value);
    const descricao = document.getElementById('sensor-descricao').value.trim();

    if (!nome)     return mostrarAlertaModal('Informe o nome do sensor.');
    if (!chave)    return mostrarAlertaModal('A chave não foi gerada. Digite o nome do sensor.');
    if (!ambiente) return mostrarAlertaModal('Informe o ambiente.');

    elBtnSalvarSensor.disabled  = true;
    elBtnSalvarSensor.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Salvando...';

    try {
        const resposta = await fetch(ENDPOINT_NOVO_SENSOR, {
            method:      'POST',
            credentials: 'include',
            headers:     { 'Content-Type': 'application/json' },
            body:        JSON.stringify({ nome, chave_sensor: chave, ambiente, tipo_sensor: tipo, pino_dados: pino, descricao }),
        });

        const json = await resposta.json();

        if (json.status === 'sucesso') {
            bootstrap.Modal.getInstance(document.getElementById('modalNovoSensor')).hide();
            await carregarSensores(json.dados.sensor_id);
            mostrarAlerta(`Sensor "${nome}" cadastrado! Chave: ${chave}`, 'success');
        } else {
            mostrarAlertaModal(json.mensagem);
        }

    } catch (_) {
        mostrarAlertaModal('Erro de conexão. Tente novamente.');
    } finally {
        elBtnSalvarSensor.disabled  = false;
        elBtnSalvarSensor.innerHTML = '<i class="bi bi-floppy me-2"></i>Cadastrar';
    }
});

// --- Inicialização ---------------------------------------
carregarSensores();

