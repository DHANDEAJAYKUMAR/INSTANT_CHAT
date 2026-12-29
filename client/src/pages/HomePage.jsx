import { useContext, useState } from 'react'
import { ChatContext } from '../context/ChatContext'
import ChatContainer from '../components/ChatContainer'
import ChatSidebar from '../components/ChatSidebar'
import RightSidebar from '../components/RightSidebar'

const HomePage = () => {
  const { users, selectedUser } = useContext(ChatContext)
  const [showInfo, setShowInfo] = useState(false)

  return (
    <main className={`grid h-dvh grid-cols-[minmax(0,1fr)] overflow-hidden md:grid-cols-[21rem_minmax(0,1fr)] ${selectedUser && showInfo ? 'lg:grid-cols-[21rem_minmax(0,1fr)_19rem]' : ''}`}>
      <ChatSidebar />
      {selectedUser ? (
        <ChatContainer key={selectedUser._id} onInfo={() => setShowInfo(!showInfo)} />
      ) : (
        <div className='grid place-content-center justify-items-center gap-2 p-8 text-center max-md:hidden'>
          <p className='rounded-theirs bg-white px-6 py-4 text-lg font-medium'>{users?.length === 0 ? 'Your chats will open here.' : 'Choose a person on the left to start.'}</p>
        </div>
      )}
      {selectedUser && showInfo && <RightSidebar onClose={() => setShowInfo(false)} />}
    </main>
  )
}

export default HomePage
