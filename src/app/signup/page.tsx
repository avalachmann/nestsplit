import AuthForm from "../auth/AuthForm";

export const metadata = { title: "Sign up · NestSplit" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  return <AuthForm mode="signup" next={typeof next === "string" ? next : "/groups"} />;
}
