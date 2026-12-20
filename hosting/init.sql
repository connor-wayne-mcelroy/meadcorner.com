\getenv password JOURNAL_PASSWORD
CREATE ROLE journal LOGIN PASSWORD :'password';
ALTER DATABASE journal OWNER TO journal;
