# Sensorial

Base do MVP da loja de objetos sensoriais impressos em 3D. O projeto começa pela experiência da vitrine: apresentação da marca, coleção demonstrativa, busca, filtros, escolha de cor e sacola local.

## Rodar localmente

Requer Node.js 20 ou superior.

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

`npm run dev` é o modo de desenvolvimento e pode ser mais lento. Para reproduzir a experiência de produção localmente, rode `npm run build` e depois `npm run start`.

## Estado atual

- A loja mostra somente produtos ativos cadastrados no Supabase; não há catálogo de demonstração.
- A vitrine tem banners rotativos e a busca do header oferece sugestões; os resultados abrem em `/buscar`.
- A fonte Rubik é servida localmente e a home mantém as seções estáticas no servidor.
- Busca, filtros, variantes de cor e quantidades da sacola funcionam no navegador; a sacola ainda não persiste entre sessões.
- O checkout transparente integra Mercado Pago Orders API (Pix e cartão via Core Methods) e Melhor Envio. As chaves ficam criptografadas no painel e os segredos nunca são enviados ao navegador.
- O painel administrativo inicial usa Supabase Auth e RLS para catálogo, pedidos e fila de produção.
- Mercado Pago e Melhor Envio ainda não estão configurados.

## Preparar o painel Supabase

1. Execute `npm install` para instalar `@supabase/ssr`, `@supabase/supabase-js` e `zod` e atualizar o lockfile.
2. Crie um projeto Supabase e informe `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no `.env.local`.
3. Aplique os arquivos de `supabase/migrations` em ordem pelo SQL Editor do projeto Supabase.
4. Em `.env.local`, preencha também `SUPABASE_SECRET_KEY` com a chave secreta do projeto. Rode `npm run admin:create` para criar sua conta administradora com senha digitada sem exibição no terminal.
5. Inicie a aplicação e entre em `/admin/login`.

O painel web usa a chave publicável com políticas RLS. As rotas privadas do checkout também precisam de `SUPABASE_SECRET_KEY` no servidor para ler as credenciais protegidas e validar estoque/preços. Estoque e ficha técnica ficam em `product_specs` e `product_variant_specs`.

O comando de criação usa uma chave Supabase secreta apenas localmente, via `.env.local`; não configure essa chave na Vercel nem a envie ao GitHub.

## Configurar pagamentos e frete

1. Aplique a migration `202612020003_checkout_integrations.sql` no Supabase, depois das migrations iniciais.
2. Configure `SUPABASE_SECRET_KEY` e `SENSORIAL_SETTINGS_ENCRYPTION_KEY` nas variáveis de ambiente do servidor (local e Vercel). Gere a chave AES com o comando indicado em `.env.example`; mantenha a mesma chave enquanto houver credenciais salvas.
3. Entre em `/admin/configuracoes` e informe Public Key, Access Token e segredo de webhook do Mercado Pago. Escolha Teste ou Produção, habilite Pix/cartão e configure o desconto Pix.
4. No Melhor Envio, selecione Sandbox/Produção, preencha CEP de origem, e-mail de suporte e Client ID/Secret. Cadastre no aplicativo a URL de callback mostrada no admin, salve as configurações e use “Conectar conta Melhor Envio” para autorizar o escopo `shipping-calculate`. Os tokens são guardados criptografados e renovados no servidor; o botão de teste valida a conexão.
5. Copie a URL de webhook exibida no admin para a aplicação do Mercado Pago e habilite o evento de Orders.
6. Cadastre no admin cada produto ativo com preço, estoque, peso e dimensões embaladas válidas, além da categoria, cor e ilustração. A vitrine, as sugestões de busca e as páginas de produto passam a usar esse catálogo do Supabase.
7. Configure `CRON_SECRET` no servidor. O Cron da Vercel verifica diariamente pedidos Pix pendentes há mais de 24 horas, consulta o Mercado Pago e só cancela/libera a reserva se o provedor confirmar o cancelamento.

As rotas de checkout recalculam valores pelo catálogo Supabase, reservam estoque ao criar o pedido e liberam a reserva quando a cobrança falha ou é cancelada. O cron verifica cobranças Pix pendentes e libera a reserva apenas após confirmar o cancelamento no Mercado Pago. O pagamento em produção depende de credenciais reais, domínio/webhook configurados e dados reais do catálogo.

## Contas de cliente e cartões salvos

1. Aplique também `202612030004_customer_saved_cards.sql` no Supabase.
2. Em Authentication → URL Configuration do Supabase, configure a URL principal da loja e inclua os redirects `https://SEU-DOMINIO/auth/callback` e `http://localhost:3000/auth/callback` na lista permitida. O provedor de e-mail do Supabase precisa estar ativo para enviar links de acesso.
3. Clientes podem entrar em `/conta` por link de e-mail. No checkout, uma opção explícita salva o cartão no cofre tokenizado do Mercado Pago. A Sensorial guarda apenas o vínculo do cliente com o Mercado Pago; número, validade e CVV ficam fora do banco da loja. Para pagar com cartão salvo, o Mercado Pago solicita o CVV novamente.
4. Telefone, CPF e CEP recebem máscara; ao informar um CEP válido, rua, bairro, cidade e UF são consultados no ViaCEP e podem ser ajustados antes de calcular o frete. Em uma conta autenticada, os dados de contato e entrega também são guardados criptografados no Supabase; no checkout sem conta, o rascunho fica apenas na sessão atual do navegador. CPF e dados de cartão não entram no rascunho local.
5. Aplique também `202612030005_customer_account.sql`. A conta reúne perfil (dados pessoais protegidos por criptografia), até 20 endereços salvos e criptografados, histórico e itens dos pedidos, favoritos e sacola sincronizados no Supabase, além de cartões tokenizados no Mercado Pago. O pedido aparece associado à conta quando é feito com o mesmo e-mail verificado.
6. Na tela `/admin/pedidos`, informe código e URL HTTPS de rastreio ao despachar. O cliente acompanha o pedido em `/conta`; o link abre o rastreador da transportadora.
