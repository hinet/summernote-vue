// Silence jsdom canvas noise from env.isFontInstalled
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
