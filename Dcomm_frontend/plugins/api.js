import Auth from '@/api/auth'
import User from '@/api/user'
import Friend from '@/api/friend'
import Upload from '@/api/upload'
import Post from '@/api/post'
import Reaction from '@/api/reaction'
import Comment from '@/api/comment'
import Search from '@/api/search'
import Conversation from '@/api/conversation'
import Token from '@/api/token'
import Notification from '~/api/notification'
import Admin from '~/api/admin'
import Security from '~/api/security'
import Discover from '~/api/discover'
import Wallet from '~/api/wallet'

export default (context, inject) => {
  // Initialize API factories
  const factories = {
    auth: Auth(context.$axios),
    user: User(context.$axios),
    friend: Friend(context.$axios),
    upload: Upload(context.$axios),
    post: Post(context.$axios),
    reaction: Reaction(context.$axios),
    comment: Comment(context.$axios),
    search: Search(context.$axios),
    conversation: Conversation(context.$axios),
    token: Token(context.$axios),
    notification: Notification(context.$axios),
    admin: Admin(context.$axios),
    security: Security(context.$axios),
    discover: Discover(context.$axios),
    wallet: Wallet(context.$axios)
  }

  // Inject $api
  inject('api', factories)
}
