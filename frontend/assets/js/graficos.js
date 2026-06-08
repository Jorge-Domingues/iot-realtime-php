// =========================================================
// graficos.js - Gráficos de temperatura e umidade por hora
// =========================================================

const ENDPOINT_SENSORES = '../backend/api/status.php';
const ENDPOINT_GRAFICOS = '../backend/api/graficos.php';

// --- Cores dos gráficos ----------------------------------
const COR_TEMP       = 'rgba(239, 68, 68, 1)';
const COR_TEMP_FILL  = 'rgba(239, 68, 68, 0.08)';
const COR_TEMP_MIN   = 'rgba(239, 68, 68, 0.35)';
const COR_UMID       = 'rgba(59, 130, 246, 1)';
const COR_UMID_FILL  = 'rgba(59, 130, 246, 0.08)';
const COR_UMID_MIN   = 'rgba(59, 130, 246, 0.35)';

// --- Elementos do DOM ------------------------------------
const elSelectSensor = document.getElementById('select-sensor');
const elInputData    = document.getElementById('input-data');
const elBtnBuscar    = document.getElementById('btn-buscar');
const elAviso        = document.getElementById('aviso-graficos');
const elSecaoGraf    = document.getElementById('secao-graficos');
const elTotalPontos  = document.getElementById('total-pontos');
const elDataExibida  = document.getElementById('data-exibida');
const elSensorNome   = document.getElementById('sensor-exibido');

// --- Instâncias dos gráficos ----------------------------
let chartTemp = null;
let chartUmid = null;

// --- Inicializa a data com hoje -------------------------
elInputData.value = new Date().toISOString().slice(0, 10);

// --- Carrega lista de sensores --------------------------
async function carregarSensores() {
    try {
        const resp = await fetch(ENDPOINT_SENSORES, { credentials: 'include' });
        const json = await resp.json();

        if (json.status !== 'sucesso') return;

        elSelectSensor.innerHTML = '<option value="">Selecione um sensor...</option>';

        json.dados.sensores.forEach(s => {
            const opt = document.createElement('option');
            opt.value       = s.id;
            opt.textContent = `${s.nome} — ${s.ambiente}`;
            elSelectSensor.appendChild(opt);
        });

        // Auto-seleciona o primeiro sensor e carrega o gráfico
        if (json.dados.sensores.length > 0) {
            elSelectSensor.value = json.dados.sensores[0].id;
            carregarGraficos();
        }

    } catch (e) {
        console.error('Erro ao carregar sensores:', e);
    }
}

// --- Carrega os dados e atualiza os gráficos ------------
async function carregarGraficos() {
    const sensorId = elSelectSensor.value;
    const data     = elInputData.value;

    if (!sensorId) {
        mostrarAviso('Selecione um sensor para visualizar os gráficos.');
        return;
    }
    if (!data) {
        mostrarAviso('Selecione uma data.');
        return;
    }

    elBtnBuscar.disabled  = true;
    elBtnBuscar.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Carregando...';
    ocultarAviso();

    try {
        const url  = `${ENDPOINT_GRAFICOS}?sensor_id=${sensorId}&data=${data}`;
        const resp = await fetch(url, { credentials: 'include' });
        const json = await resp.json();

        if (json.status !== 'sucesso') {
            mostrarAviso(json.mensagem);
            return;
        }

        const d = json.dados;

        if (d.total_pontos === 0) {
            mostrarAviso(`Nenhuma leitura encontrada para ${formatarData(data)}.`);
            elSecaoGraficos?.classList.add('d-none');
            return;
        }

        // Atualiza informações do cabeçalho
        if (elTotalPontos)  elTotalPontos.textContent  = `${d.total_pontos} hora${d.total_pontos !== 1 ? 's' : ''} com dados`;
        if (elDataExibida)  elDataExibida.textContent   = formatarData(data);
        if (elSensorNome)   elSensorNome.textContent    = `${d.sensor.nome} — ${d.sensor.ambiente}`;

        elSecaoGraf?.classList.remove('d-none');

        renderizarGraficoTemperatura(d.labels, d.temperatura, d.temp_min, d.temp_max);
        renderizarGraficoUmidade(d.labels, d.umidade, d.umid_min, d.umid_max);

    } catch (e) {
        mostrarAviso('Erro ao buscar dados. Verifique a conexão.');
        console.error(e);
    } finally {
        elBtnBuscar.disabled  = false;
        elBtnBuscar.innerHTML = '<i class="bi bi-bar-chart-line me-2"></i>Exibir Gráficos';
    }
}

// --- Configuração base compartilhada dos gráficos -------
function opcoesBase(unidade, corGrade = '#e5e7eb') {
    return {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
            legend: {
                position: 'top',
                labels: {
                    font: { family: 'Inter, sans-serif', size: 12 },
                    usePointStyle: true,
                    boxWidth: 8,
                },
            },
            tooltip: {
                backgroundColor: 'rgba(17,24,39,0.9)',
                titleFont: { family: 'Inter, sans-serif', size: 12 },
                bodyFont:  { family: 'Inter, sans-serif', size: 12 },
                callbacks: {
                    label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y}${unidade}`,
                },
            },
        },
        scales: {
            x: {
                grid:   { color: corGrade },
                ticks:  { font: { family: 'Inter, sans-serif', size: 11 } },
            },
            y: {
                grid:   { color: corGrade },
                ticks:  {
                    font: { family: 'Inter, sans-serif', size: 11 },
                    callback: v => `${v}${unidade}`,
                },
            },
        },
    };
}

// --- Gráfico de Temperatura ------------------------------
function renderizarGraficoTemperatura(labels, media, min, max) {
    const ctx = document.getElementById('grafico-temperatura').getContext('2d');

    if (chartTemp) chartTemp.destroy();

    chartTemp = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label:           'Média (°C)',
                    data:            media,
                    borderColor:     COR_TEMP,
                    backgroundColor: COR_TEMP_FILL,
                    borderWidth:     2.5,
                    pointRadius:     4,
                    pointHoverRadius: 6,
                    fill:            true,
                    tension:         0.4,
                },
                {
                    label:           'Máxima (°C)',
                    data:            max,
                    borderColor:     COR_TEMP_MIN,
                    borderWidth:     1.5,
                    borderDash:      [5, 4],
                    pointRadius:     3,
                    fill:            false,
                    tension:         0.4,
                },
                {
                    label:           'Mínima (°C)',
                    data:            min,
                    borderColor:     COR_TEMP_MIN,
                    borderWidth:     1.5,
                    borderDash:      [5, 4],
                    pointRadius:     3,
                    fill:            false,
                    tension:         0.4,
                },
            ],
        },
        options: opcoesBase('°C'),
    });
}

// --- Gráfico de Umidade ----------------------------------
function renderizarGraficoUmidade(labels, media, min, max) {
    const ctx = document.getElementById('grafico-umidade').getContext('2d');

    if (chartUmid) chartUmid.destroy();

    chartUmid = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label:           'Média (%)',
                    data:            media,
                    borderColor:     COR_UMID,
                    backgroundColor: COR_UMID_FILL,
                    borderWidth:     2.5,
                    pointRadius:     4,
                    pointHoverRadius: 6,
                    fill:            true,
                    tension:         0.4,
                },
                {
                    label:           'Máxima (%)',
                    data:            max,
                    borderColor:     COR_UMID_MIN,
                    borderWidth:     1.5,
                    borderDash:      [5, 4],
                    pointRadius:     3,
                    fill:            false,
                    tension:         0.4,
                },
                {
                    label:           'Mínima (%)',
                    data:            min,
                    borderColor:     COR_UMID_MIN,
                    borderWidth:     1.5,
                    borderDash:      [5, 4],
                    pointRadius:     3,
                    fill:            false,
                    tension:         0.4,
                },
            ],
        },
        options: opcoesBase('%'),
    });
}

// --- Utilitários -----------------------------------------
function formatarData(str) {
    if (!str) return '';
    const [a, m, d] = str.split('-');
    return `${d}/${m}/${a}`;
}

function mostrarAviso(msg) {
    elAviso.textContent = msg;
    elAviso.classList.remove('d-none');
    elSecaoGraf?.classList.add('d-none');
}

function ocultarAviso() {
    elAviso.classList.add('d-none');
}

// --- Eventos ---------------------------------------------
elBtnBuscar.addEventListener('click', carregarGraficos);

elInputData.addEventListener('keydown', e => {
    if (e.key === 'Enter') carregarGraficos();
});

// --- Inicialização ---------------------------------------
carregarSensores();
