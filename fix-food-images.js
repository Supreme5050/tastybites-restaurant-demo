const fs = require("fs");
const path = require("path");

const file = path.join(process.cwd(), "app", "page.tsx");

if (!fs.existsSync(file)) {
  console.error("\nERROR: app\\page.tsx was not found.");
  console.error("Run this fix from inside your tastybites-restaurant-phase1 project folder.\n");
  process.exit(1);
}

let text = fs.readFileSync(file, "utf8");

const fixes = [
  {
    name: "Smoky Jollof Rice",
    url: "https://image.okayafrica.com/?imageId=220062&width=1200"
  },
  {
    name: "Fried Rice",
    url: "https://wazobiaafricankitchen.com/wp-content/uploads/1606016.jpg"
  },
  {
    name: "Egusi Soup",
    url: "https://alaowerri.com/images/egusi-soup.jpg"
  },
  {
    name: "Pounded Yam",
    url: "https://upload.wikimedia.org/wikipedia/commons/b/b7/Egusi_Soup_with_Poundo.jpg"
  },
  {
    name: "Grilled Chicken",
    url: "https://images.deliveryhero.io/image/talabat/MenuItems/20191216_Talabat_Qat_637138451339433581.jpg"
  },
  {
    name: "Chapman",
    url: "https://wfg32p.s3.amazonaws.com/media/dishes/chapman_6105-reg.jpg"
  }
];

let changed = 0;

for (const fix of fixes) {
  const escapedName = fix.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `(name:\\s*"${escapedName}"[\\s\\S]*?image:\\s*")[^"]+(")`,
    "m"
  );

  if (pattern.test(text)) {
    text = text.replace(pattern, `$1${fix.url}$2`);
    console.log(`Fixed: ${fix.name}`);
    changed++;
  } else {
    console.warn(`Could not find menu item: ${fix.name}`);
  }
}

if (changed === 0) {
  console.error("\nNo menu images were changed. Your page structure may be different.");
  process.exit(1);
}

fs.writeFileSync(file, text, "utf8");

console.log(`\nDone. Corrected ${changed} food image reference(s).`);
console.log("Now run:");
console.log("  npx tsc --noEmit");
console.log("  npm run build");
console.log("  npm run dev -- -p 3002\n");
