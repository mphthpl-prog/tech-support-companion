import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PromptInput,
  PromptInputProvider,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";

afterEach(cleanup);

describe("Chat message submission", () => {
  it("sends the entered message and clears it after a successful submission", async () => {
    const onSubmit = vi.fn();
    render(
      <PromptInputProvider>
        <PromptInput onSubmit={onSubmit}>
          <PromptInputTextarea aria-label="Message" />
          <PromptInputSubmit />
        </PromptInput>
      </PromptInputProvider>,
    );
    const input = screen.getByRole("textbox", { name: "Message" });
    fireEvent.change(input, { target: { value: "My Wi-Fi keeps disconnecting" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        { text: "My Wi-Fi keeps disconnecting", files: [] },
        expect.objectContaining({ type: "submit" }),
      );
      expect(input).toHaveValue("");
    });
  });

  it("keeps the entered message when submission fails", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Unable to send"));
    render(
      <PromptInputProvider>
        <PromptInput onSubmit={onSubmit}>
          <PromptInputTextarea aria-label="Message" />
          <PromptInputSubmit />
        </PromptInput>
      </PromptInputProvider>,
    );
    const input = screen.getByRole("textbox", { name: "Message" });
    fireEvent.change(input, { target: { value: "My printer is offline" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(input).toHaveValue("My printer is offline");
    });
  });
});