import { constants } from "node:fs";
import { access, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { delimiter, isAbsolute, join } from "node:path";
import { ExtensionContext, workspace } from "vscode";
import { LanguageClient } from "vscode-languageclient/node";

let client: LanguageClient | undefined;

async function findBlood() {
  const configured = workspace
    .getConfiguration("blood")
    .get<string>("path")
    ?.trim();
  const dirs = (process.env.PATH ?? "").split(delimiter).filter(isAbsolute);
  if (process.platform === "linux") {
    dirs.push(join(homedir(), ".local", "bin"));
  }
  const binary = process.platform === "win32" ? "blood.exe" : "blood";
  for (const file of configured
    ? [configured]
    : dirs.map((dir) => join(dir, binary))) {
    if (!isAbsolute(file)) {
      continue;
    }
    try {
      await access(file, constants.X_OK);
      if ((await stat(file)).isFile()) {
        return file;
      }
    } catch {
      // Missing or inaccessible binaries leave syntax support available.
    }
  }
  return undefined;
}

export function activate(context: ExtensionContext) {
  async function start() {
    const command = await findBlood();
    if (command) {
      client = new LanguageClient(
        "blood",
        "Blood",
        { command, args: ["lsp"] },
        {
          documentSelector: [{ scheme: "file", language: "blood" }],
          connectionOptions: { maxRestartCount: 3 },
        },
      );
      await client.start();
    }
  }
  if (workspace.isTrusted) {
    return start();
  }
  context.subscriptions.push(workspace.onDidGrantWorkspaceTrust(start));
  return undefined;
}

export function deactivate() {
  return client?.stop();
}
