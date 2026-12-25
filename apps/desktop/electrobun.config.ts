import type { ElectrobunConfig } from "electrobun";
const isDev = process.env["ELECTROBUN_BUILD_ENV"] === "dev";
export default {
	app: {
    name: isDev ? "Babilonia Compras Dev" : "Babilonia Compras",
    identifier: "com.babiloniacompras.desktop",
    version: "0.3.0",
  },
	build: {
		mainProcess: "bun",
		bun: {
			entrypoint: "src/bun/index.ts",
		},
		// Vite builds to dist/, we copy from there
		copy: {
			"dist/index.html": "views/mainview/index.html",
			"dist/assets": "views/mainview/assets",
		},
		// Ignore Vite output in watch mode — HMR handles view rebuilds separately
		watchIgnore: ["dist/**"],
		mac: {
			bundleCEF: false,
		},
		linux: {
			bundleCEF: false,
		},
		win: {
			bundleCEF: false,
		},
	},
} satisfies ElectrobunConfig;
