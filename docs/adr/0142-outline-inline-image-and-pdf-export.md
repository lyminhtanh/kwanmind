# Dàn ý: ảnh inline và xuất PDF từ Dàn ý kèm Định nghĩa/Nhãn màu

PO-O4 and PO-O10 (reference outline app audit, 2026-12-15; owner ruling accepts
all PO items including Parked ones) extend the Dàn ý (ADR 0048/0049) without
changing the default view: the app still opens on Bản đồ.

**Ảnh inline (PO-O4).** A Chủ đề with an Ảnh trong node (ADR 0038) shows a
48px thumbnail in its Dàn ý row, loaded from the per-device media store
through the existing `imageUrls`/`loadImageUrls` adapter — no bytes enter
the File bản đồ and no new storage is introduced. When the blob is missing
on this device (map opened on another device), the row shows a labelled
placeholder ("Ảnh ở trên máy khác" / "Image on another device") and never
breaks; collapsed or filtered-out rows render no thumbnail at all, exactly
like their text. The pure seam `outlineImageState` (none/present/
missing-blob) in `src/lib/outline-export.ts` decides the three states.

**Xuất PDF từ Dàn ý (PO-O10).** A text-outline PDF (the Dàn ý read
top-to-bottom, paginated) with opt-in Định nghĩa lines and Nhãn màu labels.
It reuses the existing lazy pdf-lib + Be Vietnam Pro subset pipeline
(`buildOutlinePdf` in `export-pdf.ts`); the Bản đồ PDF is unchanged. The
pure content model `buildOutlineLines` (MapState in, lines out) excludes
collapsed and over-cap topics exactly like `flattenOutline`, so exported
rows match visible rows. Portable core + adapters: the content model is
pure and testable; only the PDF renderer touches pdf-lib/font loading.

**PO-O5 verified, unchanged.** The "Chỉ việc chưa xong" filter label/behaviour
already match GLOSSARY ("Việc chưa xong"); no label fix was needed.

Status: accepted (PO decision, implemented with this ADR).
