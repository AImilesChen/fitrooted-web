import {defineConfig,globalIgnores} from 'eslint/config';
import next from 'eslint-config-next/core-web-vitals';
export default defineConfig([...next,{rules:{'@next/next/no-img-element':'off','react-hooks/set-state-in-effect':'off'}},globalIgnores(['.next/**','.open-next/**','.open-next-prior-*/**','tmp/open-next-before-solar-build/**','.wrangler/**','next-env.d.ts'])]);
