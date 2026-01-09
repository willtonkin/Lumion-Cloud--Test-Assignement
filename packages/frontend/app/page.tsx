'use client'

import { useAuth } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { MessagesSquare } from 'lucide-react'

export default function Home() {
  const { user, loading, authenticated } = useAuth()
  const router = useRouter()

  // Redirect to /chat if user is authenticated
  useEffect(() => {
    if (!loading && authenticated) {
      router.push('/chat')
    }
  }, [loading, authenticated, router])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <Skeleton className="h-8 w-64 mx-auto" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4 mx-auto" />
          </CardContent>
        </Card>
      </div>
    )
  }

  // Show login/register page if user is not authenticated
  if (!authenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-6">
              <MessagesSquare className="w-24 h-24 text-primary" strokeWidth={1.5} />
            </div>
            <CardTitle className="text-3xl">Welcome to Chat Application</CardTitle>
            <CardDescription className="text-lg">
              Sign in or create an account to start chatting
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row justify-center">
            <Button asChild className="w-full sm:w-auto">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link href="/register">Sign Up</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Show loading state while redirecting
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Skeleton className="h-8 w-64" />
    </div>
  )
}
