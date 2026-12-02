import { describe, expect, mock, test } from "bun:test";
import { Eol } from "../src/eol.js";

describe('Eol', () => {
    test('defined', () => {
        expect(Eol).toBeDefined(Eol);
//        expect(add(2, 3)).toBe(5);
//        expect(add(-1, 1)).toBe(0);
    });
    /*
  test("非同期関数の戻り値を検証できる", async () => {
    const result = await fetchGreeting("Bun");
    expect(result).toBe("Hello, Bun!");
  });

  test("モック関数を呼び出し検証できる", () => {
    const callback = mock((x: number) => x * 2);
    const output = callback(4);

    expect(output).toBe(8);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(4);
  });
  */
});

