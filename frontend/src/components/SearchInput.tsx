interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

export const SearchInput = ({ value, onChange, placeholder }: SearchInputProps) => (
  <input
    type="search"
    className="input"
    placeholder={placeholder}
    aria-label={placeholder}
    value={value}
    onChange={(event) => onChange(event.target.value)}
  />
);
