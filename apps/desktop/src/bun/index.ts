import { BrowserWindow } from "electrobun/main";
const DEFAULT_API_URL = "http://localhost:3000";
const DEFAULT_VIEW_URL = "views://mainview/index.html";

const apiBaseUrl = process.env["BABILONIA_API_URL"] ?? DEFAULT_API_URL;
const viewUrl =
  process.env["BABILONIA_DESKTOP_VIEW_URL"] ??
  process.env["BABILONIA_DESKTOP_UI_URL"] ??
  DEFAULT_VIEW_URL;
  
const mainWindow = new BrowserWindow({
	title: "React + Tailwind + Vite",
	url: viewUrl,
	frame: {
		width: 900,
		height: 700,
		x: 200,
		y: 200,
	},
});

console.log(
  `Electrobun iniciado | Vista: ${viewUrl} | API compartida: ${apiBaseUrl}`,
);
void mainWindow;