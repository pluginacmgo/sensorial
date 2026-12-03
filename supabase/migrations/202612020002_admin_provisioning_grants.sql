-- Permite que o comando local com chave secreta promova o perfil recém-criado.
-- Esta chave é usada somente pelo script local de provisionamento, nunca pelo painel web.
grant select, update on public.profiles to service_role;
