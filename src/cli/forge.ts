#!/usr/bin/env node
import process from "node:process";
import {
  createCommandHelp,
  createScaffoldReport,
  formatScaffoldReport,
  scaffoldCommands,
  type ForgeCommand
} from "../harness/scaffold";

const [commandInput = "help", ...args] = process.argv.slice(2);

if (commandInput === "help" || commandInput === "--help" || commandInput === "-h") {
  console.log(createCommandHelp());
  process.exit(0);
}

if (commandInput === "generate" && args.includes("--help")) {
  console.log([
    "Game Forge generator scaffold",
    "",
    "Available once CODX-8 implements generation:",
    "  forge generate topdown --name <name>",
    "  forge generate platformer --name <name>",
    "  forge generate system --name <name>",
    "  forge generate prefab --name <name>"
  ].join("\n"));
  process.exit(0);
}

if (!isForgeCommand(commandInput)) {
  console.error(`Unknown forge command: ${commandInput}`);
  console.error("");
  console.error(createCommandHelp());
  process.exit(1);
}

const report = createScaffoldReport(commandInput, args);

console.log(formatScaffoldReport(report));

function isForgeCommand(value: string): value is ForgeCommand {
  return scaffoldCommands.includes(value as ForgeCommand);
}
