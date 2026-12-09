# ER Diagram

```mermaid
erDiagram
    Organization ||--o{ Event : "has many"
    Event ||--o{ PageSection : "has many"
    Event ||--o{ FormField : "has many"
    Event ||--o{ TicketCategory : "has many"
    Event ||--o{ Registration : "has many"
    TicketCategory ||--o{ Registration : "has many"

    Organization {
        String id PK
        String name
        String email UK
        String phone
        String passwordHash
        String logoUrl "nullable"
        String description "nullable"
        Role role "default ORG"
        Boolean isActive "default true"
        DateTime createdAt
        DateTime updatedAt
    }

    Event {
        String id PK
        String organizationId FK
        String name
        String slug UK
        String description
        String category
        DateTime startAt
        DateTime endAt
        EventMode mode
        String venue "nullable"
        String onlineLink "nullable"
        String organizerName
        String contactEmail
        String contactPhone "nullable"
        String bannerUrl "nullable"
        String logoUrl "nullable"
        EventStatus status "default DRAFT"
        DateTime registrationOpensAt "nullable"
        DateTime registrationClosesAt "nullable"
        Int maxRegistrations "nullable"
        Boolean registrationsClosed "default false"
        Boolean takenDown "default false"
        Json theme
        DateTime createdAt
        DateTime updatedAt
    }

    PageSection {
        String id PK
        String eventId FK
        SectionType type
        String title
        Json content
        Int position
        Boolean enabled "default true"
        DateTime createdAt
        DateTime updatedAt
    }

    FormField {
        String id PK
        String eventId FK
        String key "unique per event"
        String label
        FieldType type
        Boolean required
        String placeholder "nullable"
        Json options "nullable"
        Json validation "nullable"
        Int position
        DateTime createdAt
        DateTime updatedAt
    }

    TicketCategory {
        String id PK
        String eventId FK
        String name
        String description "nullable"
        Int quantity
        Int position
        DateTime createdAt
        DateTime updatedAt
    }

    Registration {
        String id PK
        String eventId FK
        String ticketCategoryId FK
        String registrationCode UK
        String fullName
        String email
        String phone "nullable"
        Json answers
        RegistrationStatus status "default CONFIRMED"
        DateTime createdAt
        DateTime updatedAt
    }
```

## Notes

- `Organization.email` is unique.
- `Event.slug` is unique. `Event` has index `(organizationId, status)`.
- `FormField` has a unique constraint on `(eventId, key)`. Reserved keys: `full_name`, `email`, `phone`.
- `Registration` has unique `(eventId, email)` and unique `registrationCode`. Indexes: `(eventId, createdAt)`, `(ticketCategoryId)`.
- `TicketCategory -> Registration` uses `ON DELETE RESTRICT` so a category with registrations cannot be removed.
- Other relations use `ON DELETE CASCADE` from the parent.
