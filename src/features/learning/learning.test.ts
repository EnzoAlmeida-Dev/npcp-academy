import { describe, expect, it } from "vitest";

import { dueFor, parseBlockDues } from "./deadlines";
import { youtubeEmbedUrl, youtubeVideoId } from "./youtube";

describe("youtubeVideoId", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtube.com/watch?v=dQw4w9WgXcQ&list=PL123", "dQw4w9WgXcQ"],
    ["https://m.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/live/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ])("reconhece %s", (url, id) => {
    expect(youtubeVideoId(url)).toBe(id);
  });

  it.each([
    "https://vimeo.com/123456",
    "https://www.youtube.com/playlist?list=PL123",
    "https://www.youtube.com/watch?v=curto",
    "https://youtube.com.golpe.com/watch?v=dQw4w9WgXcQ",
    "javascript:alert(1)",
    "nao e link",
  ])("recusa %s", (url) => {
    expect(youtubeVideoId(url)).toBeNull();
  });
});

describe("youtubeEmbedUrl", () => {
  it("usa o dominio sem cookies e mantem o inicio", () => {
    expect(youtubeEmbedUrl("https://youtu.be/dQw4w9WgXcQ?t=90")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&start=90",
    );
    expect(
      youtubeEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s"),
    ).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&start=90");
    expect(youtubeEmbedUrl("https://vimeo.com/123")).toBeNull();
  });
});

describe("prazos do membro", () => {
  const event = {
    ends_on: "2026-12-20",
    block_dues: { b1: "2026-12-10", ruim: 5 } as unknown,
  };

  it("usa o prazo proprio do bloco ou o do evento", () => {
    const dues = parseBlockDues(event.block_dues);
    expect(dues).toEqual({ b1: "2026-12-10" });
    expect(dueFor({ ends_on: event.ends_on, dues }, "b1")).toEqual({
      day: "2026-12-10",
      own: true,
    });
    expect(dueFor({ ends_on: event.ends_on, dues }, "b2")).toEqual({
      day: "2026-12-20",
      own: false,
    });
    expect(dueFor(null, "b1")).toBeNull();
  });

  it("ignora formato inesperado", () => {
    expect(parseBlockDues(null)).toEqual({});
    expect(parseBlockDues(["x"])).toEqual({});
  });
});
