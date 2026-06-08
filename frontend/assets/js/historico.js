// =========================================================
// historico.js - Lógica da página de histórico de leituras
// Busca as leituras via API com paginação
// =========================================================

const ENDPOINT_LISTAR = '../backend/api/listar.php';
const LIMITE_POR_PAGINA = 20;

let paginaAtual  = 1;
let totalPaginas = 1;

// --- Elementos do DOM ------------------------------------
const elTbody      = document.getElementById('historico-tbody');
const elPaginacao  = document.getElementById('paginacao');
const elTotalReg   = document.getElementById('total-registros');
const elBtnAnterior = document.getElementById('btn-anterior');
const elBtnProximo  = document.getElementById('btn-proximo');
const elPaginaInfo  = document.getElementById('pagina-info');

// --- Funções auxiliares ----------------------------------

/**
 * Formata uma data/hora no padrão brasileiro.
 */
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

/**
 * Renderiza as linhas da tabela.
 */
function renderizarTabela(leituras) {
    elTbody.innerHTML = '';

    if (leituras.length === 0) {
        elTbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="bi bi-inbox d-block fs-3 mb-2"></i>
                    Nenhuma leitura encontrada.
                </td>
            </tr>`;
        return;
    }

    leituras.forEach((leitura, index) => {
        const offset = (paginaAtual - 1) * LIMITE_POR_PAGINA;
        const num    = offset + index + 1;

        const linha = `
            <tr>
                <td class="text-muted">${num}</td>
                <td>${escapeHtml(leitura.sensor_nome)}</td>
                <td><strong>${parseFloat(leitura.temperatura).toFixed(1)}</strong> &deg;C</td>
                <td><strong>${parseFloat(leitura.umidade).toFixed(1)}</strong> %</td>
                <td>${escapeHtml(leitura.ambiente)}</td>
                <td class="text-muted">${formatarData(leitura.criado_em)}</td>
            </tr>`;

        elTbody.insertAdjacentHTML('beforeend', linha);
    });
}

/**
 * Escapa HTML para evitar XSS.
 */
function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str ?? '';
    return d.innerHTML;
}

/**
 * Atualiza os controles de paginação.
 */
function atualizarPaginacao() {
    if (elPaginaInfo) {
        elPaginaInfo.textContent = `Página ${paginaAtual} de ${totalPaginas}`;
    }
    if (elBtnAnterior) elBtnAnterior.disabled = (paginaAtual <= 1);
    if (elBtnProximo)  elBtnProximo.disabled  = (paginaAtual >= totalPaginas);
}

// --- Carrega os dados ------------------------------------

async function carregarHistorico(pagina = 1) {
    paginaAtual = pagina;

    if (elTbody) {
        elTbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <span class="spinner-border spinner-border-sm me-2" role="status"></span>
                    Carregando...
                </td>
            </tr>`;
    }

    try {
        const url = `${ENDPOINT_LISTAR}?pagina=${pagina}&limite=${LIMITE_POR_PAGINA}`;
        const resposta = await fetch(url);
        const json     = await resposta.json();

        if (json.status !== 'sucesso') {
            console.warn('Resposta da API:', json.mensagem);
            return;
        }

        const { leituras, total, total_paginas } = json.dados;

        totalPaginas = total_paginas;

        if (elTotalReg) {
            elTotalReg.textContent = `${total} registro${total !== 1 ? 's' : ''}`;
        }

        renderizarTabela(leituras);
        atualizarPaginacao();

    } catch (erro) {
        console.error('Erro ao buscar histórico:', erro);
        if (elTbody) {
            elTbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-danger py-4">
                        <i class="bi bi-exclamation-triangle d-block fs-3 mb-2"></i>
                        Erro ao carregar os dados.
                    </td>
                </tr>`;
        }
    }
}

// --- Eventos de paginação --------------------------------
if (elBtnAnterior) {
    elBtnAnterior.addEventListener('click', () => {
        if (paginaAtual > 1) carregarHistorico(paginaAtual - 1);
    });
}

if (elBtnProximo) {
    elBtnProximo.addEventListener('click', () => {
        if (paginaAtual < totalPaginas) carregarHistorico(paginaAtual + 1);
    });
}

// --- Inicialização ---------------------------------------
carregarHistorico(1);
