'use strict';
import commonjs from '@rollup/plugin-commonjs';
import resolve from '@rollup/plugin-node-resolve';
import typescript from 'rollup-plugin-typescript2';
import 'dotenv/config';

export default {
    input: 'src/main.ts',
    output: {
        file: process.env.SCREEPS_SCRIPTS_PATH,
        format: 'cjs',
        sourcemap: true
    },

    plugins: [
        resolve({ rootDir: 'src' }),
        commonjs(),
        typescript({ tsconfig: './tsconfig.json', noEmitOnError: !process.env.ROLLUP_WATCH })
    ]
};
