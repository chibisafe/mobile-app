import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(__dirname, "..", "assets", "images");
const sourceIcon = path.join(
	__dirname,
	"..",
	"..",
	"chibisafe",
	"packages",
	"next",
	"public",
	"android-chrome-512x512.png",
);

async function generate() {
	const iconBuffer = await sharp(sourceIcon).png().toBuffer();

	// Regular app icon (1024x1024) — icon with dark background, slight padding
	await sharp({
		create: {
			width: 1024,
			height: 1024,
			channels: 4,
			background: { r: 15, g: 17, b: 23, alpha: 1 }, // #0f1117
		},
	})
		.composite([
			{
				input: await sharp(iconBuffer).resize(780, 780).toBuffer(),
				gravity: "centre",
			},
		])
		.png()
		.toFile(path.join(assetsDir, "icon.png"));

	console.log("Created icon.png (1024x1024 with dark bg)");

	// Adaptive icon foreground (1024x1024) — transparent bg, icon centered
	// with enough padding so content stays in the ~66% safe zone
	await sharp({
		create: {
			width: 1024,
			height: 1024,
			channels: 4,
			background: { r: 0, g: 0, b: 0, alpha: 0 },
		},
	})
		.composite([
			{
				input: await sharp(iconBuffer).resize(580, 580).toBuffer(),
				gravity: "centre",
			},
		])
		.png()
		.toFile(path.join(assetsDir, "adaptive-icon.png"));

	console.log("Created adaptive-icon.png (1024x1024 with padding)");

	// Splash icon (512x512) — transparent bg
	await sharp({
		create: {
			width: 512,
			height: 512,
			channels: 4,
			background: { r: 0, g: 0, b: 0, alpha: 0 },
		},
	})
		.composite([
			{
				input: await sharp(iconBuffer).resize(400, 400).toBuffer(),
				gravity: "centre",
			},
		])
		.png()
		.toFile(path.join(assetsDir, "splash-icon.png"));

	console.log("Created splash-icon.png (512x512)");

	// Favicon (48x48)
	await sharp(iconBuffer).resize(48, 48).png().toFile(path.join(assetsDir, "favicon.png"));

	console.log("Created favicon.png (48x48)");
}

generate().catch(console.error);
