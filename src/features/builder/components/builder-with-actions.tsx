// Builder plus its Review actions: save to creations and share image.
"use client";

import type { ComponentProps } from "react";
import { SaveCreationButton } from "@/features/creations/components/save-creation-button";
import { ShareImageButton } from "@/features/share/share-image-dialog";
import { Builder } from "./builder";

export function BuilderWithActions(
  props: Omit<ComponentProps<typeof Builder>, "renderReviewActions">,
) {
  return (
    <Builder
      {...props}
      renderReviewActions={(recipe, name) => (
        <>
          <SaveCreationButton recipe={recipe} suggestedName={name} />
          <ShareImageButton recipe={recipe} name={name} level={props.level} />
        </>
      )}
    />
  );
}
