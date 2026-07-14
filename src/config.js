// import 'dotenv/config';

export default {
	token: process.env.DISCORD_TOKEN,
	targetUserIds: process.env.TARGET_USER_IDS?.split(',') ?? [],
	targetChannelIds: process.env.TARGET_CHANNEL_IDS?.split(',') ?? [],

	piper: {
		model: process.env.PIPER_MODEL,
		volume: Number(process.env.PIPER_VOLUME ?? 1),
		lengthScale: Number(process.env.PIPER_LENGTH_SCALE ?? 1.05),
		sentenceSilence: Number(process.env.PIPER_SENTENCE_SILENCE ?? 0.2),
	},
};
