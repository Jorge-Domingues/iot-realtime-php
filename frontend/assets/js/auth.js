// =========================================================
// auth.js - Verificação de sessão e logout compartilhado
// Incluir em TODAS as páginas protegidas (antes do JS da página)
// =========================================================

const ENDPOINT_SESSAO = '../backend/api/sessao.php';
const ENDPOINT_LOGOUT = '../backend/api/logout.php';
const PAGINA_LOGIN    = 'login.html';

// --- Verifica sessão ao carregar a página ----------------
(async function verificarSessao() {
    try {
        const resposta = await fetch(ENDPOINT_SESSAO, { credentials: 'include' });
        const json     = await resposta.json();

        if (json.status !== 'sucesso') {
            window.location.href = PAGINA_LOGIN;
            return;
        }

        // Exibe o nome do usuário na navbar
        const elUsuario = document.getElementById('navbar-usuario');
        if (elUsuario) {
            elUsuario.textContent = json.dados.login;
        }

    } catch (_) {
        window.location.href = PAGINA_LOGIN;
    }
})();

// --- Botão de logout ------------------------------------
document.addEventListener('DOMContentLoaded', () => {
    const btnLogout = document.getElementById('btn-logout');
    if (!btnLogout) return;

    btnLogout.addEventListener('click', async (e) => {
        e.preventDefault();

        try {
            await fetch(ENDPOINT_LOGOUT, {
                method:      'POST',
                credentials: 'include',
            });
        } catch (_) {
            // Mesmo com erro de rede, redireciona
        }

        window.location.href = PAGINA_LOGIN;
    });
});
