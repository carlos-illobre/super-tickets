# Letra de la maqueta 3

[Kanit](https://github.com/cadsondemak/kanit), la letra que usa PancakeSwap, tal como la sirve Google
Fonts: el juego latino (`U+0000-00FF` y algunos signos más, con las tildes, la ñ, ¿ y ¡) en tres
pesos.

| Archivo | Peso | Para qué |
|---|---|---|
| `kanit-400.woff2` | 400 | El texto común y los rótulos del menú |
| `kanit-500.woff2` | 500 | Los importes de las listas, los datos de una ficha |
| `kanit-600.woff2` | 600 | Títulos, botones, nombres, los importes grandes |

La licencia es la [SIL Open Font License 1.1](OFL.txt): se puede usar, copiar y servir con la
aplicación, siempre con este archivo de licencia al lado, y no se puede vender la letra sola.

En la maqueta va incrustada (en base64) para que el archivo no pida nada afuera. La aplicación sirve
estos mismos archivos desde su servidor, porque la política de seguridad es `default-src 'self'`: no
se puede traer de `fonts.googleapis.com`.
