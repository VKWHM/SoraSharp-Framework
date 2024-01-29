export const HOST: string  = import.meta.env.MODE === "production"
    ? window.location.host
    : `${window.location.hostname}:8080`;

export const URL_ORIGIN: string = `${window.location.protocol}//${HOST}`