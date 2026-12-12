import { describe, expect, it, vi } from "vitest";
import { createTranslator, deeplTranslator, googleTranslator } from "@/lib/translate/providers";

const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("traductores", () => {
  it("DeepL usa el endpoint gratuito para claves :fx y pide español de España", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ translations: [{ text: "Hola" }] }));
    const out = await deeplTranslator("abc:fx", fetchMock as unknown as typeof fetch).translate(["Hello"]);
    expect(out).toEqual(["Hola"]);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("https://api-free.deepl.com/v2/translate");
    expect(JSON.parse(String(init?.body))).toMatchObject({ target_lang: "ES", source_lang: "EN", text: ["Hello"] });
    expect((init?.headers as Record<string, string>).Authorization).toBe("DeepL-Auth-Key abc:fx");
  });

  it("DeepL Pro usa api.deepl.com y propaga errores HTTP", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({}, 456));
    await expect(deeplTranslator("pro-key", fetchMock as unknown as typeof fetch).translate(["x"])).rejects.toThrow("456");
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toBe("https://api.deepl.com/v2/translate");
  });

  it("Google Translate devuelve el texto traducido", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ data: { translations: [{ translatedText: "Adiós" }] } }));
    expect(await googleTranslator("k", fetchMock as unknown as typeof fetch).translate(["Bye"])).toEqual(["Adiós"]);
  });

  it("elige proveedor según las variables (DeepL tiene prioridad) o ninguno", () => {
    expect(createTranslator({})).toBeNull();
    expect(createTranslator({ GOOGLE_TRANSLATE_API_KEY: "g" })?.id).toBe("google");
    expect(createTranslator({ GOOGLE_TRANSLATE_API_KEY: "g", DEEPL_API_KEY: "d:fx" })?.id).toBe("deepl");
  });
});
