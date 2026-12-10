// Usage: pnpm hash-password   (prompts without echo)  →  paste the output into OWNER_PASSWORD_HASH
import { hashPassword } from "../server/_core/password";

function promptHidden(label: string): Promise<string> {
  return new Promise(resolve => {
    process.stdout.write(label);
    const stdin = process.stdin;
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (ch: string) => {
      for (const c of ch) {
        if (c === "\r" || c === "\n") {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          return resolve(value);
        }
        if (c === "\u0003") process.exit(1);
        if (c === "\u007f" || c === "\b") value = value.slice(0, -1);
        else value += c;
      }
    };
    stdin.on("data", onData);
  });
}

const password = await promptHidden("Mot de passe (12 caractères minimum) : ");
if (password.length < 12) {
  console.error("Trop court : 12 caractères minimum.");
  process.exit(1);
}
console.log("\nOWNER_PASSWORD_HASH=" + (await hashPassword(password)));
