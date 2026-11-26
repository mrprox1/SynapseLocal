import { expect, test } from "vitest";
import { useUi } from "./ui";
import { useWorkspace } from "./workspace";

test("opening a PDF under the docs or tickets folder selects the Files view", () => {
  const previous = useWorkspace.getState();
  const ui = useUi.getState();
  try {
    useWorkspace.setState({ pdfs: ["docs/report.PDF", "tickets/attachment.pdf"] });
    for (const path of ["docs/report.PDF", "tickets/attachment.pdf"]) {
      useUi.getState().openPath(path);
      expect(useUi.getState()).toMatchObject({ current: path, view: "files" });
    }
  } finally {
    useWorkspace.setState(previous, true);
    useUi.setState(ui, true);
  }
});
