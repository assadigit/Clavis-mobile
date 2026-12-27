import { execFileSync } from "node:child_process";
const BASE = "http://127.0.0.1:5183";
function ab(...args) { return execFileSync("agent-browser", args, { encoding: "utf8", timeout: 60000 }); }
const saveState = `(() => {
  for (const b of document.querySelectorAll('[role=button]')) {
    const l = (b.getAttribute('aria-label') || '').toLowerCase();
    if (l === 'save') return JSON.stringify({ disabled: b.disabled === true || b.getAttribute('aria-disabled') === 'true', opacity: getComputedStyle(b).opacity });
  }
  return 'NO SAVE';
})()`;
ab("open", `${BASE}/?stage=newitem`);
ab("wait", "1000");
/* type a name, leave the value EMPTY — the pre-§174 gate state */
ab("find", "role", "textbox", "click", "--name", "Item name");
ab("type", "Fields only");
console.log("name typed, value empty:", ab("eval", saveState).trim());
/* add a field row and name it */
ab("find", "role", "button", "click", "--name", "Add field");
ab("wait", "400");
ab("snapshot", "-i");
