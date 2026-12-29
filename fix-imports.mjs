#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync, statSync } from 'fs';
import { join, extname } from 'path';

const ROOT = '/home/moise2007/projet/dev/imofast-crm/apps/backend/src';

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...walk(fullPath));
    } else if (extname(entry) === '.ts') {
      files.push(fullPath);
    }
  }
  return files;
}

function fixImports(content: string, filePath: string): string {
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
      // Check if it's a relative import to a sibling module
      if (importPath.includes('../')) {
        return `from '${importPath}.js'`;
      }
      return match;
    }
  );

  // Fix ApiResponse duplicate import - rename shared one
  if (result.includes("import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger'") &&
      result.includes("import { ApiResponse } from '../../shared/interfaces/index.js'")) {
    result = result.replace(
      "import { ApiResponse } from '../../shared/interfaces/index.js'",
      "import { ApiResponse as ApiResponseType } from '../../shared/interfaces/index.js'"
    );
    // Also fix the Promise<ApiResponse> to Promise<ApiResponseType>
    result = result.replace(/Promise<ApiResponse>/g, 'Promise<ApiResponseType>');
  }

  // Fix UserRole import from enums
  result = result.replace(
    /import \{ UserRole \} from ['"]\.\.\/\.\.\/shared\/enums\/index\.js['"]/g,
    "import { UserRole as UserRoleEnum } from '../../shared/enums/index.js'"
  );
  // Fix usage of UserRole to UserRoleEnum in Roles decorator
  result = result.replace(/@Roles\(UserRole\./g, '@Roles(UserRoleEnum.');
  result = result.replace(/role\?: UserRole/g, 'role?: UserRoleEnum');

  return result;
}

const files = walk(ROOT);
console.log(`Found ${files.length} TypeScript files`);

let fixedCount = 0;
for (const file of files) {
  const content = readFileSync(file, 'utf-8');
  const fixed = fixImports(content, file);
  if (fixed !== content) {
    writeFileSync(file, fixed, 'utf-8');
    fixedCount++;
    console.log(`Fixed: ${file}`);
  }
}

console.log(`Fixed ${fixedCount} files`);