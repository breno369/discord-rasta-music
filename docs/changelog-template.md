# Gabarito de Manutenção do Changelog (Para o Agente IA)

Para garantir que um agente de IA mantenha exatamente o mesmo padrão do seu `changelog.md`, ele deve seguir este conjunto estrito de regras de formatação e sintaxe.

## Regras de Estrutura e Escrita

* **Padrão Base:** Seguir o formato [Keep a Changelog](https://keepachangelog.com/pt-BR/).
* **Voz e Tempo Verbal:** Utilizar sempre a voz passiva ou o particípio passado no início de cada bullet point (ex: *Criado*, *Definida*, *Instalado*, *Configurado*).
* **Concordância:** O verbo inicial deve concordar em gênero e número com o item modificado (ex: *Criada a base*, *Definido o uso*, *Adicionadas regras*).
* **Granularidade (Bullet Points):** Toda alteração deve ser um item de lista (`* `). Alterações complexas devem usar listas aninhadas com recuo de dois espaços.
* **Subcategorias:** Permitido e encorajado o uso de sufixos na categoria para agrupar configurações técnicas sob o formato `### Categoria — Contexto` (ex: `### Added — VS Code Configuration`).
* **Formatação Markdown:**
  * Nomes de arquivos, comandos, extensões, variáveis e valores devem estar em *inline code* (ex: `node_modules`, `"type": "module"`).
  * Termos conceituais importantes podem ser destacados em **negrito** (ex: **Single Responsibility Principle**).
* **Pontuação:** Todo bullet point deve terminar obrigatoriamente com ponto final (`.`).

## Modelo Base (Template para a IA)

```markdown
## [Versão] - AAAA-MM-DD ou [Unreleased]

### [Categoria Padrão: Added, Changed, Deprecated, Removed, Fixed, Security, Architecture] — [Contexto Opcional]

* [Verbo no particípio passado] [ação realizada/recurso modificado].
* [Verbo no particípio passado] [configuração macro]:
  * [Detalhe 1].
  * [Detalhe 2].
```
