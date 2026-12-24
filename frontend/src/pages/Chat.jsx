import { askQuestion, listMessages } from "../api/client";
import useRecords from "../api/useRecords";
import Conversation from "../components/Conversation";
import TicketForm from "../components/TicketForm";

export default function Chat({ workspaceId, tickets, onCreated }) {
  const ticketed = new Set(tickets.map(ticket => ticket.message_id));
  const history = useRecords(listMessages, workspaceId);
  return <Conversation history={history} send={question => askQuestion(workspaceId, question)}
    action={message => <TicketForm workspaceId={workspaceId} message={message} onCreated={onCreated}
      hasTicket={ticketed.has(message.message_id ?? message.id)} />} />;
}
