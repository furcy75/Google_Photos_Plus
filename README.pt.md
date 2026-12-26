<div align="center">

<img src="extension/icons/icon128.png" alt="Google Photos Plus" width="88" height="88" />

# Google Photos Plus

**Ferramenta minimalista e ultrarrápida para organizar o Google Fotos no Windows e Linux.**

[![Version](https://img.shields.io/badge/version-2.1.0-2563eb?style=flat-square)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-16a34a?style=flat-square)](extension/manifest.json)
[![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20Linux-4f46e5?style=flat-square)](#instalação-arquivo-único-zero-dependências)
[![License: MIT](https://img.shields.io/badge/license-MIT-64748b?style=flat-square)](LICENSE)

<p align="center">
  <a href="README.md"><img src="docs/flags/en.svg" width="20" height="14" alt="EN" /> English</a> &nbsp;·&nbsp;
  <a href="README.fr.md"><img src="docs/flags/fr.svg" width="20" height="14" alt="FR" /> Français</a> &nbsp;·&nbsp;
  <a href="README.es.md"><img src="docs/flags/es.svg" width="20" height="14" alt="ES" /> Español</a> &nbsp;·&nbsp;
  <a href="README.de.md"><img src="docs/flags/de.svg" width="20" height="14" alt="DE" /> Deutsch</a> &nbsp;·&nbsp;
  <a href="README.it.md"><img src="docs/flags/it.svg" width="20" height="14" alt="IT" /> Italiano</a> &nbsp;·&nbsp;
  <a href="README.pt.md"><img src="docs/flags/pt.svg" width="20" height="14" alt="PT" /> <b>Português</b></a>
</p>

</div>

---

## 🎯 Por que usar o Google Photos Plus?

Organizar milhares de fotos no Google Fotos pelo navegador é demorado: cada exclusão exige confirmação, ao fechar a janela você perde onde parou, não dá para validar/desvalidar fotos nem filtrar apenas as não verificadas, e desde 2025 o Google removeu o acesso completo à biblioteca via API.

**Google Photos Plus** abre o Google Fotos em sua própria janela de aplicativo (`--app`) com uma extensão Manifest V3 100 % local, leve e sem travamentos.

---

## ✨ Principais vantagens

- **⚡ Minimalista e fluido**: barra ultracompacta (`Data · Ant. / Excluir / Próx. · ⚙️ / Minimizar`), sem desfoque pesado de GPU.
- **🔒 100 % local e privado**: sem servidores externos, sem telemetria, usando diretamente sua sessão habitual do Google.
- **🛡️ Exclusão segura**: envia sempre para a **Lixeira do Google Fotos** (60 dias) e nunca confirma exclusões permanentes automaticamente.
- **💻 Windows e Linux, 0 dependências**: um único instalador ([`install.cmd`](install.cmd)) sem Python nem Node.js.
- **☁️ Sync e Backup JSON**: sincroniza o ponto de parada via Chrome Sync + exportar/importar JSON em 1 clique com mesclagem inteligente.

---

## 🛠️ Funcionalidades e opções configuráveis

### Controles compactos sempre discretos
- **📅 Data da foto** exibida diretamente na barra inferior.
- **🗑️ Exclusão em 1 clique (`Del`, `S` ou `X`)** para a lixeira com avanço automático.
- **✅ Faixa verde «✓ Vérifié» no canto inferior direito (`V`)**: clique ou pressione **`V`** a qualquer momento para **validar ou desvalidar** a foto que está vendo.

### Todas as outras funções em `⚙️ Opções`
- **🔍 Filtro «Apenas não verificadas» (`F`)**: suaviza as verificadas na grade e as pula automaticamente com `→` / `←`.
- **🔖 Marcadores independentes (`B`)**: até 200 marcadores com notas personalizadas.
- **📍 Retomada automática, parada manual (`M`) e histórico**.
- **💾 Backup e restauração JSON** (mesclagem sem perdas ou substituição completa).
- **🔄 Atualizações automáticas**: verifica novas releases no GitHub a cada 24 h, inclui atalho de atualização (`install.cmd --update`) e botão integrado **`↻ Recharger`**.
- **🎛️ Preferências ajustáveis**: exclusão direta sem pop-up, validação automática ao avançar (`→` / `Espaço`), mostrar data, mostrar faixa verde ou exibir botões extras na barra (desativado por padrão).

---

## 🚀 Instalação (arquivo único, zero dependências)

- **Windows**: duplo clique em **`install.cmd`**.
- **Linux**: execute `sh install.cmd` no terminal.

O `install.cmd` copia permanentemente a extensão, cria os atalhos **`Google Photos Plus`**, copia o caminho para a área de transferência e abre `chrome://extensions/`. Ative uma vez **Modo do desenvolvedor → Carregar sem compactação → `Ctrl+V` → Confirmar**.

- **Desinstalar**: `install.cmd --uninstall` (Windows) / `sh install.cmd --uninstall` (Linux).

---

## ⌨️ Atalhos de teclado

| Tecla | Ação |
|---|---|
| `→` ou `Espaço` | Próxima foto *(valida se ativo; `Espaço` pausa vídeos)* |
| `←` | Foto anterior |
| `Del`, `S` ou `X` | Mover para a lixeira em 1 clique |
| `V` | Validar / Desvalidar a foto atual |
| `F` | Alternar filtro **Apenas não verificadas** |
| `B` | Adicionar / remover **Marcador** 🔖 |
| `M` | Definir / remover **Parada manual** 📌 |
| `H` | Minimizar / exibir a barra |
| `Esc` | Fechar o painel de opções |

Licença [MIT](LICENSE).
