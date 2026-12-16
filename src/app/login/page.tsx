import AuthForm from "../auth/AuthForm";

export const metadata = { title: "Log in · NestSplit" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return <AuthForm mode="login" next={typeof next === "string" ? next : "/groups"} />;
}
