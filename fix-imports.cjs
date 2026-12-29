const fs = require('fs');
const path = require('path');

const ROOT = '/home/moise2007/projet/dev/imofast-crm/apps/backend/src';

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    if (fs.statSync(fullPath).isDirectory()) {
      files.push(...walk(fullPath));
    } else if (path.extname(entry) === '.ts') {
      files.push(fullPath);
    }
  }
  return files;
}

function fixImports(content, filePath) {
  let result = content;

  // Fix shared imports - add /index.js
  result = result.replace(
    /from ['"]\.\.\/\.\.\/shared\/enums['"]/g,
    "from '../../shared/enums/index.js'"
  );
  result = result.replace(
    /from ['"]\.\.\/\.\.\/shared\/interfaces['"]/g,
    "from '../../shared/interfaces/index.js'"
  );
  result = result.replace(
    /from ['"]\.\.\/\.\.\/shared\/dtos['"]/g,
    "from '../../shared/dtos/index.js'"
  );
  result = result.replace(
    /from ['"]\.\.\/\.\.\/shared\/utils['"]/g,
    "from '../../shared/utils/index.js'"
  );

  // Fix common imports - add /index.js or .js
  result = result.replace(
    /from ['"]\.\.\/\.\.\/common\/storage\/storage\.service['"]/g,
    "from '../../common/storage/storage.service.js'"
  );
  result = result.replace(
    /from ['"]\.\.\/\.\.\/common\/storage\/storage\.module['"]/g,
    "from '../../common/storage/storage.module.js'"
  );
  result = result.replace(
    /from ['"]\.\.\/\.\.\/common\/guards\/roles\.guard['"]/g,
    "from '../../common/guards/roles.guard.js'"
  );
  result = result.replace(
    /from ['"]\.\.\/\.\.\/common\/guards\/permissions\.guard['"]/g,
    "from '../../common/guards/permissions.guard.js'"
  );
  result = result.replace(
    /from ['"]\.\.\/\.\.\/common\/decorators\/roles\.decorator['"]/g,
    "from '../../common/decorators/roles.decorator.js'"
  );
  result = result.replace(
    /from ['"]\.\.\/\.\.\/common\/decorators\/permissions\.decorator['"]/g,
    "from '../../common/decorators/permissions.decorator.js'"
  );

  // Fix sibling imports - add .js
  result = result.replace(
    /from ['"](\.\/[^'"]+)['"]/g,
    (match, importPath) => {
      if (importPath.endsWith('.js')) return match;
      if (importPath.includes('node:') || importPath.startsWith('@')) return match;
      return `from '${importPath}.js'`;
    }
  );

  // Fix parent directory imports - add .js
  result = result.replace(
    /from ['"](\.\.\/[^'"]+)['"]/g,
    (match, importPath) => {
      if (importPath.endsWith('.js')) return match;
      if (importPath.includes('node:') || importPath.startsWith('@')) return match;
      if (importPath.includes('../')) {
        return `from '${importPath}.js'`;
      }
      return match;
    }
  );

  // Fix ApiResponse duplicate import - rename shared one to ApiResponseType
  // Check if file imports ApiResponse from @nestjs/swagger AND from shared/interfaces
  const hasSwaggerApiResponse = result.includes("ApiResponse") && result.includes("@nestjs/swagger");
  const hasSharedApiResponse = result.includes("import {") && result.includes("ApiResponse") && result.includes("shared/interfaces");
  
  if (hasSwaggerApiResponse && hasSharedApiResponse) {
    // Replace the shared ApiResponse import with alias
    result = result.replace(
      /import \{([^}]*)ApiResponse([^}]*)\} from ['"]\.\.\/\.\.\/shared\/interfaces\/index\.js['"]/g,
      (match, before, after) => {
        const cleaned = before + after;
        if (cleaned.trim() === '') {
          return '';
        }
        return `import {${cleaned.trim()}, ApiResponse as ApiResponseType } from '../../shared/interfaces/index.js'`;
      }
    );
    // Also fix simple case
    result = result.replace(
      "import { ApiResponse } from '../../shared/interfaces/index.js'",
      "import { ApiResponse as ApiResponseType } from '../../shared/interfaces/index.js'"
    );
    // Fix Promise<ApiResponse> to Promise<ApiResponseType>
    result = result.replace(/Promise<ApiResponse\b(?!Type)/g, 'Promise<ApiResponseType');
    // Fix return type annotations
    result = result.replace(/: Promise<ApiResponse\b(?!Type)/g, ': Promise<ApiResponseType');
  }

  // Fix UserRole import - if it's aliased as UserRoleEnum, fix all usages
  if (result.includes("import { UserRole as UserRoleEnum } from '../../shared/enums/index.js'")) {
    result = result.replace(/@Roles\(UserRole\./g, '@Roles(UserRoleEnum.');
    result = result.replace(/\bUserRole\.(ADMIN|MANAGER|AGENT)\b/g, 'UserRoleEnum.$1');
    result = result.replace(/role\?: UserRole\b/g, 'role?: UserRoleEnum');
  }

  // Fix any remaining UserRole import without alias
  if (result.includes("import { UserRole } from '../../shared/enums/index.js'") &&
      !result.includes("import { UserRole as UserRoleEnum }")) {
    if (result.includes('@Roles(UserRole.')) {
      result = result.replace(
        "import { UserRole } from '../../shared/enums/index.js'",
        "import { UserRole as UserRoleEnum } from '../../shared/enums/index.js'"
      );
      result = result.replace(/@Roles\(UserRole\./g, '@Roles(UserRoleEnum.');
      result = result.replace(/\bUserRole\.(ADMIN|MANAGER|AGENT)\b/g, 'UserRoleEnum.$1');
    }
  }

  return result;
}

const files = walk(ROOT);
console.log(`Found ${files.length} TypeScript files`);

let fixedCount = 0;
for (const file of files) {
  const content = fs.readFileSync(file, 'utf-8');
  const fixed = fixImports(content, file);
  if (fixed !== content) {
    fs.writeFileSync(file, fixed, 'utf-8');
    fixedCount++;
    console.log(`Fixed: ${file}`);
  }
}

console.log(`Fixed ${fixedCount} files`);