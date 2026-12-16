import Link from "next/link";

const features = [
  {
    title: "Save listings together",
    body: "Your whole group keeps candidate apartments in one place, with rent, utilities, deposit and distance to campus.",
  },
  {
    title: "Split the rent fairly",
    body: "Split equally, by room size, by features like a private bathroom, or by income. See each person's true monthly cost.",
  },
  {
    title: "Compare and vote",
    body: "Line up every listing by cost per person and distance, then vote and comment to decide as a group.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col items-start gap-5 pt-6 sm:pt-12">
        <span className="rounded-full bg-brand-light px-3 py-1 text-sm font-medium text-brand-dark">
          For roommate groups choosing a place
        </span>
        <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          &ldquo;$2,400 for three bedrooms&rdquo; isn&rsquo;t always $800 each.
        </h1>
        <p className="max-w-xl text-lg text-muted">
          NestSplit shows your group what each person really pays for every
          apartment you&rsquo;re considering, before anyone signs a lease.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/signup"
            className="rounded-lg bg-brand px-5 py-3 font-medium text-white hover:bg-brand-dark"
          >
            Get started
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-line bg-white px-5 py-3 font-medium hover:border-brand"
          >
            Log in
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {features.map((f, i) => (
          <div key={f.title} className="rounded-xl border border-line bg-white p-5">
            <div className="mb-3 grid h-8 w-8 place-items-center rounded-full bg-accent/15 font-semibold text-accent">
              {i + 1}
            </div>
            <h2 className="mb-1 font-semibold">{f.title}</h2>
            <p className="text-sm text-muted">{f.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
