import { createClient } from "@supabase/supabase-js";
import { stdin, stdout } from "node:process";

function readTerminal(prompt, { hidden = false } = {}) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error("Rode este comando em um terminal interativo.");
  }

  return new Promise((resolve, reject) => {
    let value = "";
    stdout.write(prompt);
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();

    function finish(error) {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    }

    function onData(chunk) {
      for (const char of chunk) {
        if (char === "\u0003") {
          finish(new Error("Comando cancelado."));
          return;
        }
        if (char === "\r" || char === "\n") {
          finish();
          return;
        }
        if (char === "\u007f" || char === "\b") {
          if (value.length > 0) {
            value = value.slice(0, -1);
            if (!hidden) stdout.write("\b \b");
          }
          continue;
        }
        if (char >= " ") {
          value += char;
          if (!hidden) stdout.write(char);
        }
      }
    }

    stdin.on("data", onData);
  });
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no .env.local.");
  }

  const email = (await readTerminal("E-mail do admin: ")).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Informe um e-mail válido.");
  const fullName = (await readTerminal("Nome (opcional): ")).trim();
  const password = await readTerminal("Senha (mínimo 12 caracteres; não será exibida): ", { hidden: true });
  if (password.length < 12) throw new Error("A senha deve ter pelo menos 12 caracteres.");

  const supabase = createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: fullName ? { full_name: fullName } : {},
  });
  if (error) throw new Error(`Não foi possível criar a conta: ${error.message}`);

  const { error: roleError } = await supabase.from("profiles").update({ role: "admin" }).eq("id", data.user.id);
  if (roleError) {
    await supabase.auth.admin.deleteUser(data.user.id);
    throw new Error(`A conta foi desfeita porque não foi possível definir o perfil admin: ${roleError.message}`);
  }

  stdout.write(`Conta admin criada para ${email}. Entre em /admin/login.\n`);
}

main().catch(error => {
  stdout.write(`${error instanceof Error ? error.message : "Erro inesperado."}\n`);
  process.exitCode = 1;
});
