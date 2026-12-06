# msiphone — vitrine de iPhones

Vitrine web da msiphone, revenda de iPhones lacrados e seminovos. O cliente vê os aparelhos disponíveis (modelo, armazenamento, bateria, preço e garantia), simula a troca do aparelho usado e fecha o atendimento pelo WhatsApp com a mensagem já preenchida.

## Como rodar

Requisito: Node.js 18 ou superior.

```bash
npm start        # sobe em http://localhost:3000
npm test         # roda os testes automatizados
```

## Estrutura

- `index.html` e `src/` — front-end em React (vitrine, trade-in, FAQ, navegação).
- `server.js` — servidor HTTP em Node puro que serve os arquivos estáticos com camadas de segurança.
- `test/` — testes automatizados com `node:test`.
- `.github/workflows/ci.yml` — integração contínua no GitHub Actions (Node 18 e 20).

## Segurança do servidor

- Apenas métodos GET e HEAD.
- Rate limit de 80 requisições por minuto por IP.
- Bloqueio de path traversal, padrões de injeção (XSS/SQL) e URLs com codificação inválida.
- Bloqueio de arquivos sensíveis (`.env`, `.git`, chaves, backups) e de user-agents de scanners.
- Cabeçalhos de segurança: CSP, HSTS, X-Frame-Options, nosniff, Permissions-Policy.
