import { notFound } from "next/navigation";
import { DesignReview } from "./DesignReview";

export default function DesignReviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <DesignReview />;
}
